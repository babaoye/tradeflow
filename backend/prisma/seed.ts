/// <reference types="node" />
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { TRADE_CONFIGS } from '../../shared/src/constants/trades';
import { TradeType } from '../../shared/src/types';

const prisma = new PrismaClient();

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

function generatePortalToken(): string {
  return `portal_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
}

function quoteNumber(n: number): string {
  return `Q-${String(n).padStart(5, '0')}`;
}

function invoiceNumber(n: number): string {
  return `INV-${String(n).padStart(5, '0')}`;
}

// ─── Demo trade businesses ────────────────────────────────────────────────────

const DEMO_TRADES: Array<{
  trade: TradeType;
  label: string;
  businessName: string;
  adminEmail: string;
}> = [
  { trade: TradeType.Plumber, label: 'Plumber', businessName: 'Demo Plumbing Co', adminEmail: 'admin@plumber.demo' },
  { trade: TradeType.Electrician, label: 'Electrician', businessName: 'Demo Electrical Services', adminEmail: 'admin@electrician.demo' },
  { trade: TradeType.HVAC, label: 'HVAC Technician', businessName: 'Demo HVAC Solutions', adminEmail: 'admin@hvac.demo' },
  { trade: TradeType.Cleaner, label: 'Cleaner', businessName: 'Demo Cleaning Services', adminEmail: 'admin@cleaner.demo' },
  { trade: TradeType.Landscaper, label: 'Landscaper', businessName: 'Demo Landscaping Co', adminEmail: 'admin@landscaper.demo' },
  { trade: TradeType.Handyman, label: 'Handyman', businessName: 'Demo Handyman Services', adminEmail: 'admin@handyman.demo' },
  { trade: TradeType.Custom, label: 'Custom Trade', businessName: 'Demo Custom Trade Co', adminEmail: 'admin@custom.demo' },
];

// ─── Sample customer data ─────────────────────────────────────────────────────

const SAMPLE_CUSTOMERS = [
  { firstName: 'Alice', lastName: 'Johnson', email: 'alice.johnson@example.com', phone: '555-0101', address: '12 Oak Street', city: 'Springfield', state: 'IL', postalCode: '62701' },
  { firstName: 'Bob', lastName: 'Williams', email: 'bob.williams@example.com', phone: '555-0102', address: '45 Maple Ave', city: 'Springfield', state: 'IL', postalCode: '62702' },
  { firstName: 'Carol', lastName: 'Davis', email: 'carol.davis@example.com', phone: '555-0103', address: '78 Pine Road', city: 'Springfield', state: 'IL', postalCode: '62703' },
];

// ─── Seed a single demo trade business ───────────────────────────────────────

async function seedDemoBusiness(
  trade: TradeType,
  label: string,
  businessName: string,
  adminEmail: string,
  quoteOffset: number,
  invoiceOffset: number,
): Promise<void> {
  const tradeConfig = TRADE_CONFIGS[trade];
  const passwordHash = await hashPassword('Demo1234!');

  // Upsert business
  const business = await prisma.business.upsert({
    where: { id: `demo-business-${trade}` },
    update: {},
    create: {
      id: `demo-business-${trade}`,
      name: businessName,
      tradeType: trade as any,
      tradeLabel: label,
      email: `info@${trade}.demo`,
      phone: '555-0100',
      address: '1 Business Park',
      city: 'Springfield',
      state: 'IL',
      country: 'US',
      postalCode: '62700',
      subscriptionPlan: 'solo',
    },
  });

  // Upsert admin user
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      businessId: business.id,
      email: adminEmail,
      passwordHash,
      firstName: 'Admin',
      lastName: label,
      role: 'admin',
      isActive: true,
    },
  });

  // Upsert trade config
  await prisma.tradeConfig.upsert({
    where: { businessId: business.id },
    update: {},
    create: {
      businessId: business.id,
      jobTypes: tradeConfig.jobTypes,
      serviceCategories: tradeConfig.serviceCategories,
      checklistTemplates: tradeConfig.checklistTemplates,
      invoiceLineItems: tradeConfig.invoiceLineItems,
    },
  });

  // Create 3 sample customers
  const customers = [];
  for (let i = 0; i < SAMPLE_CUSTOMERS.length; i++) {
    const c = SAMPLE_CUSTOMERS[i];
    const customer = await prisma.customer.upsert({
      where: { portalToken: `demo-${trade}-customer-${i}` },
      update: {},
      create: {
        businessId: business.id,
        firstName: c.firstName,
        lastName: c.lastName,
        email: `${c.firstName.toLowerCase()}.${trade}@example.com`,
        phone: c.phone,
        address: c.address,
        city: c.city,
        state: c.state,
        postalCode: c.postalCode,
        country: 'US',
        tags: ['demo'],
        portalToken: `demo-${trade}-customer-${i}`,
      },
    });
    customers.push(customer);
  }

  const jobType = tradeConfig.jobTypes[0] ?? 'General Service';

  // Create 1 accepted quote
  const quote = await prisma.quote.upsert({
    where: { quoteNumber: quoteNumber(quoteOffset) },
    update: {},
    create: {
      businessId: business.id,
      customerId: customers[0].id,
      quoteNumber: quoteNumber(quoteOffset),
      title: `${jobType} Quote`,
      status: 'accepted',
      lineItems: [{ id: '1', description: 'Labour', quantity: 2, unitPrice: 95, unit: 'hour', total: 190 }],
      subtotal: 190,
      taxRate: 10,
      taxAmount: 19,
      total: 209,
      createdBy: admin.id,
      acceptedAt: new Date(),
    },
  });

  // Create 1 completed job
  await prisma.job.upsert({
    where: { id: `demo-job-completed-${trade}` },
    update: {},
    create: {
      id: `demo-job-completed-${trade}`,
      businessId: business.id,
      customerId: customers[0].id,
      quoteId: quote.id,
      assignedTo: admin.id,
      title: `${jobType} — Completed`,
      jobType,
      status: 'completed',
      scheduledStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      scheduledEnd: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      actualStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      actualEnd: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      address: customers[0].address ?? '1 Main St',
      city: customers[0].city ?? 'Springfield',
      state: customers[0].state ?? 'IL',
      checklist: [],
      createdBy: admin.id,
    },
  });

  // Create 1 scheduled job
  await prisma.job.upsert({
    where: { id: `demo-job-scheduled-${trade}` },
    update: {},
    create: {
      id: `demo-job-scheduled-${trade}`,
      businessId: business.id,
      customerId: customers[1].id,
      assignedTo: admin.id,
      title: `${jobType} — Scheduled`,
      jobType,
      status: 'scheduled',
      scheduledStart: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      scheduledEnd: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      address: customers[1].address ?? '2 Main St',
      city: customers[1].city ?? 'Springfield',
      state: customers[1].state ?? 'IL',
      checklist: [],
      createdBy: admin.id,
    },
  });

  // Create 1 paid invoice
  await prisma.invoice.upsert({
    where: { invoiceNumber: invoiceNumber(invoiceOffset) },
    update: {},
    create: {
      businessId: business.id,
      customerId: customers[0].id,
      invoiceNumber: invoiceNumber(invoiceOffset),
      status: 'paid',
      lineItems: [{ id: '1', description: 'Labour', quantity: 2, unitPrice: 95, unit: 'hour', total: 190 }],
      subtotal: 190,
      taxRate: 10,
      taxAmount: 19,
      total: 209,
      amountPaid: 209,
      balanceDue: 0,
      dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      createdBy: admin.id,
    },
  });
}

// ─── Test business seed ───────────────────────────────────────────────────────

async function seedTestBusiness(): Promise<void> {
  console.log('  Seeding test business...');
  const passwordHash = await hashPassword('Test1234!');
  const tradeConfig = TRADE_CONFIGS[TradeType.Plumber];

  const business = await prisma.business.upsert({
    where: { id: 'test-business-plumbing' },
    update: {},
    create: {
      id: 'test-business-plumbing',
      name: 'TradeFlow Test Plumbing',
      tradeType: 'plumber',
      tradeLabel: 'Plumber',
      email: 'info@testplumbing.dev',
      phone: '555-9000',
      address: '100 Test Lane',
      city: 'Springfield',
      state: 'IL',
      country: 'US',
      postalCode: '62700',
      subscriptionPlan: 'small_team',
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      businessId: business.id,
      email: 'admin@test.com',
      passwordHash,
      firstName: 'Test',
      lastName: 'Admin',
      role: 'admin',
      isActive: true,
    },
  });

  await prisma.tradeConfig.upsert({
    where: { businessId: business.id },
    update: {},
    create: {
      businessId: business.id,
      jobTypes: tradeConfig.jobTypes,
      serviceCategories: tradeConfig.serviceCategories,
      checklistTemplates: tradeConfig.checklistTemplates,
      invoiceLineItems: tradeConfig.invoiceLineItems,
    },
  });

  // 5 realistic customers
  const testCustomers = [
    { firstName: 'James', lastName: 'Carter', email: 'james.carter@example.com', phone: '555-1001', address: '22 Elm Street', city: 'Springfield', state: 'IL', postalCode: '62701' },
    { firstName: 'Sarah', lastName: 'Mitchell', email: 'sarah.mitchell@example.com', phone: '555-1002', address: '88 Birch Ave', city: 'Springfield', state: 'IL', postalCode: '62702' },
    { firstName: 'David', lastName: 'Thompson', email: 'david.thompson@example.com', phone: '555-1003', address: '5 Cedar Court', city: 'Springfield', state: 'IL', postalCode: '62703' },
    { firstName: 'Emily', lastName: 'Roberts', email: 'emily.roberts@example.com', phone: '555-1004', address: '31 Walnut Drive', city: 'Springfield', state: 'IL', postalCode: '62704' },
    { firstName: 'Michael', lastName: 'Brown', email: 'michael.brown@example.com', phone: '555-1005', address: '67 Ash Boulevard', city: 'Springfield', state: 'IL', postalCode: '62705' },
  ];

  console.log('  Seeding customers...');
  const customers = [];
  for (let i = 0; i < testCustomers.length; i++) {
    const c = testCustomers[i];
    const customer = await prisma.customer.upsert({
      where: { portalToken: `test-plumbing-customer-${i}` },
      update: {},
      create: {
        businessId: business.id,
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email,
        phone: c.phone,
        address: c.address,
        city: c.city,
        state: c.state,
        postalCode: c.postalCode,
        country: 'US',
        tags: ['test'],
        portalToken: `test-plumbing-customer-${i}`,
      },
    });
    customers.push(customer);
  }

  // 5 jobs in various statuses
  console.log('  Seeding jobs...');
  const jobStatuses: Array<{ status: string; title: string; daysOffset: number }> = [
    { status: 'completed', title: 'Leak Repair — Completed', daysOffset: -10 },
    { status: 'in_progress', title: 'Pipe Installation — In Progress', daysOffset: 0 },
    { status: 'scheduled', title: 'Drain Cleaning — Scheduled', daysOffset: 2 },
    { status: 'unscheduled', title: 'Emergency Call-out — Unscheduled', daysOffset: 0 },
    { status: 'on_hold', title: 'Boiler Service — On Hold', daysOffset: 5 },
  ];

  const jobs = [];
  for (let i = 0; i < jobStatuses.length; i++) {
    const { status, title, daysOffset } = jobStatuses[i];
    const scheduledStart = daysOffset !== 0
      ? new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000)
      : undefined;
    const job = await prisma.job.upsert({
      where: { id: `test-job-${i}` },
      update: {},
      create: {
        id: `test-job-${i}`,
        businessId: business.id,
        customerId: customers[i % customers.length].id,
        assignedTo: admin.id,
        title,
        jobType: tradeConfig.jobTypes[i] ?? 'General Service',
        status: status as any,
        scheduledStart: scheduledStart ?? null,
        scheduledEnd: scheduledStart ? new Date(scheduledStart.getTime() + 2 * 60 * 60 * 1000) : null,
        actualStart: status === 'completed' || status === 'in_progress' ? new Date(Date.now() - 1 * 60 * 60 * 1000) : null,
        actualEnd: status === 'completed' ? new Date() : null,
        address: customers[i % customers.length].address ?? '1 Main St',
        city: customers[i % customers.length].city ?? 'Springfield',
        state: customers[i % customers.length].state ?? 'IL',
        checklist: [],
        createdBy: admin.id,
      },
    });
    jobs.push(job);
  }

  // 3 quotes: draft, sent, accepted
  console.log('  Seeding quotes...');
  const quoteData = [
    { status: 'draft', quoteNumber: 'Q-TEST-001', title: 'Leak Repair Quote' },
    { status: 'sent', quoteNumber: 'Q-TEST-002', title: 'Pipe Installation Quote' },
    { status: 'accepted', quoteNumber: 'Q-TEST-003', title: 'Drain Cleaning Quote' },
  ];

  const quotes = [];
  for (let i = 0; i < quoteData.length; i++) {
    const q = quoteData[i];
    const quote = await prisma.quote.upsert({
      where: { quoteNumber: q.quoteNumber },
      update: {},
      create: {
        businessId: business.id,
        customerId: customers[i].id,
        quoteNumber: q.quoteNumber,
        title: q.title,
        status: q.status as any,
        lineItems: [
          { id: '1', description: 'Labour', quantity: 2, unitPrice: 95, unit: 'hour', total: 190 },
          { id: '2', description: 'Call-out fee', quantity: 1, unitPrice: 80, unit: 'flat', total: 80 },
        ],
        subtotal: 270,
        taxRate: 10,
        taxAmount: 27,
        total: 297,
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        sentAt: q.status !== 'draft' ? new Date() : null,
        acceptedAt: q.status === 'accepted' ? new Date() : null,
        createdBy: admin.id,
      },
    });
    quotes.push(quote);
  }

  // 3 invoices: draft, sent, paid
  console.log('  Seeding invoices...');
  const invoiceData = [
    { status: 'draft', invoiceNumber: 'INV-TEST-001', jobIndex: 0 },
    { status: 'sent', invoiceNumber: 'INV-TEST-002', jobIndex: 1 },
    { status: 'paid', invoiceNumber: 'INV-TEST-003', jobIndex: 2 },
  ];

  for (let i = 0; i < invoiceData.length; i++) {
    const inv = invoiceData[i];
    const isPaid = inv.status === 'paid';
    await prisma.invoice.upsert({
      where: { invoiceNumber: inv.invoiceNumber },
      update: {},
      create: {
        businessId: business.id,
        customerId: customers[i].id,
        jobId: jobs[inv.jobIndex].id,
        invoiceNumber: inv.invoiceNumber,
        status: inv.status as any,
        lineItems: [
          { id: '1', description: 'Labour', quantity: 2, unitPrice: 95, unit: 'hour', total: 190 },
          { id: '2', description: 'Call-out fee', quantity: 1, unitPrice: 80, unit: 'flat', total: 80 },
        ],
        subtotal: 270,
        taxRate: 10,
        taxAmount: 27,
        total: 297,
        amountPaid: isPaid ? 297 : 0,
        balanceDue: isPaid ? 0 : 297,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        sentAt: inv.status !== 'draft' ? new Date() : null,
        paidAt: isPaid ? new Date() : null,
        createdBy: admin.id,
      },
    });
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('🌱 Starting database seed...\n');

  try {
    console.log('Seeding businesses...');
    for (let i = 0; i < DEMO_TRADES.length; i++) {
      const { trade, label, businessName, adminEmail } = DEMO_TRADES[i];
      console.log(`  → ${businessName}`);
      await seedDemoBusiness(trade, label, businessName, adminEmail, i + 1, i + 1);
    }

    console.log('\nSeeding test business...');
    await seedTestBusiness();

    console.log('\n✅ Seed completed successfully.');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
