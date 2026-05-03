import Stripe from 'stripe';
import { env } from '../../config/env';
import { prisma } from '../../config/database';

const stripe = new Stripe(env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2023-10-16',
});

export async function createCheckoutSession(businessId: string, plan: string) {
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) throw new Error('Business not found');

  let stripeCustomerId = business.stripeCustomerId;

  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: business.email || undefined,
      name: business.name,
      metadata: { businessId },
    });
    stripeCustomerId = customer.id;
    await prisma.business.update({
      where: { id: businessId },
      data: { stripeCustomerId },
    });
  }

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    payment_method_types: ['card'],
    line_items: [
      {
        price: (env as any)[`STRIPE_PRICE_ID_${plan.toUpperCase()}`] || 'price_placeholder',
        quantity: 1,
      },
    ],
    mode: 'subscription',
    success_url: `${env.CLIENT_URL}/settings/billing?success=true`,
    cancel_url: `${env.CLIENT_URL}/settings/billing?canceled=true`,
    metadata: { businessId, plan },
  });

  return session;
}

// 24.2 — Upgrade / downgrade existing subscription
export async function changeSubscriptionPlan(businessId: string, newPlan: string) {
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business?.stripeCustomerId) throw new Error('No Stripe customer found for this business');

  const subscriptions = await stripe.subscriptions.list({
    customer: business.stripeCustomerId,
    status: 'active',
    limit: 1,
  });

  const priceId = (env as any)[`STRIPE_PRICE_ID_${newPlan.toUpperCase()}`];
  if (!priceId) throw new Error(`No price ID configured for plan: ${newPlan}`);

  if (subscriptions.data.length === 0) {
    // No active subscription — create a new checkout session
    return createCheckoutSession(businessId, newPlan);
  }

  const subscription = subscriptions.data[0];
  const updated = await stripe.subscriptions.update(subscription.id, {
    items: [{ id: subscription.items.data[0].id, price: priceId }],
    proration_behavior: 'create_prorations',
    metadata: { businessId, plan: newPlan },
  });

  await prisma.business.update({
    where: { id: businessId },
    data: { subscriptionPlan: newPlan as any },
  });

  return { subscriptionId: updated.id, plan: newPlan, status: updated.status };
}

// 24.4 — Get billing status for the management screen
export async function getBillingStatus(businessId: string) {
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) throw new Error('Business not found');

  if (!business.stripeCustomerId) {
    return { plan: business.subscriptionPlan, status: 'no_subscription', invoices: [] };
  }

  const [subscriptions, invoices] = await Promise.all([
    stripe.subscriptions.list({ customer: business.stripeCustomerId, status: 'all', limit: 1 }),
    stripe.invoices.list({ customer: business.stripeCustomerId, limit: 5 }),
  ]);

  const sub = subscriptions.data[0];
  return {
    plan: business.subscriptionPlan,
    status: sub?.status ?? 'no_subscription',
    currentPeriodEnd: sub ? new Date(sub.current_period_end * 1000).toISOString() : null,
    invoices: invoices.data.map((inv) => ({
      id: inv.id,
      amount: inv.amount_paid / 100,
      status: inv.status,
      date: new Date(inv.created * 1000).toISOString(),
      pdf: inv.invoice_pdf,
    })),
  };
}

export async function handleWebhook(signature: string, payload: Buffer) {
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder'
    );
  } catch (err: any) {
    throw new Error(`Webhook Error: ${err.message}`);
  }

  const session = event.data.object as any;
  const businessId = session.metadata?.businessId;

  if (event.type === 'checkout.session.completed' && businessId) {
    const plan = session.metadata?.plan as any;
    if (plan) {
      await prisma.business.update({
        where: { id: businessId },
        data: { subscriptionPlan: plan },
      });
    }
  }

  // Handle Invoice Payments via PaymentIntent
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const invoiceId = paymentIntent.metadata?.invoiceId;
    
    if (invoiceId) {
      const amountPaid = paymentIntent.amount_received / 100; // Convert cents to dollars
      
      const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
      if (invoice) {
         const newAmountPaid = Number(invoice.amountPaid) + amountPaid;
         const newBalanceDue = Number(invoice.total || 0) - newAmountPaid;
         
         await prisma.invoice.update({
           where: { id: invoiceId },
           data: {
             amountPaid: newAmountPaid,
             balanceDue: newBalanceDue < 0 ? 0 : newBalanceDue,
             status: newBalanceDue <= 0 ? 'paid' : 'partial',
             paidAt: newBalanceDue <= 0 ? new Date() : invoice.paidAt,
             updatedAt: new Date()
           }
         });
         console.log(`[Stripe] Invoice ${invoiceId} marked as ${newBalanceDue <= 0 ? 'PAID' : 'PARTIALLY PAID'}`);
      }
    }
  }
}
