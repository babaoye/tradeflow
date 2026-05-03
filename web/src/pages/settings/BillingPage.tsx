import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';

const PLANS = [
  { id: 'solo', label: 'Solo', price: '$29/mo', features: ['1 user', 'Unlimited jobs', 'Invoicing', 'GPS tracking'] },
  { id: 'small_team', label: 'Small Team', price: '$79/mo', features: ['Up to 5 users', 'Everything in Solo', 'Team management', 'Reports'] },
  { id: 'growing_team', label: 'Growing Team', price: '$149/mo', features: ['Up to 15 users', 'Everything in Small Team', 'QuickBooks sync', 'Priority support'] },
];

export default function BillingPage() {
  const { business } = useAuthStore();
  const [billing, setBilling] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [changing, setChanging] = useState<string | null>(null);

  useEffect(() => {
    axios.get('/api/v1/billing/status')
      .then((res) => setBilling(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = async (planId: string) => {
    if (planId === business?.subscriptionPlan) return;
    setChanging(planId);
    try {
      const res = await axios.post('/api/v1/billing/change-plan', { plan: planId });
      // If a checkout URL is returned (new subscription), redirect
      if (res.data.data?.url) {
        window.location.href = res.data.data.url;
      } else {
        window.location.reload();
      }
    } catch {
      alert('Failed to change plan. Please try again.');
    } finally {
      setChanging(null);
    }
  };

  const handleNewSubscription = async (planId: string) => {
    setChanging(planId);
    try {
      const res = await axios.post('/api/v1/billing/create-checkout-session', { plan: planId });
      if (res.data.data?.url) window.location.href = res.data.data.url;
    } catch {
      alert('Failed to start checkout. Please try again.');
    } finally {
      setChanging(null);
    }
  };

  const currentPlan = business?.subscriptionPlan ?? 'solo';
  const hasSubscription = billing?.status && billing.status !== 'no_subscription';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Billing & Subscription</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your plan and payment history</p>
      </div>

      {/* Current status */}
      {!loading && billing && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Current Plan</p>
            <p className="text-2xl font-black text-slate-900 capitalize">{currentPlan.replace('_', ' ')}</p>
            {billing.currentPeriodEnd && (
              <p className="text-sm text-slate-500 mt-1">Renews {new Date(billing.currentPeriodEnd).toLocaleDateString()}</p>
            )}
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-bold capitalize ${
            billing.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
            billing.status === 'trialing' ? 'bg-blue-100 text-blue-700' :
            'bg-slate-100 text-slate-600'
          }`}>
            {billing.status?.replace('_', ' ') ?? 'No subscription'}
          </span>
        </div>
      )}

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isChanging = changing === plan.id;
          return (
            <div key={plan.id} className={`bg-white rounded-2xl p-6 shadow-sm border-2 transition ${isCurrent ? 'border-indigo-500' : 'border-slate-100 hover:border-slate-300'}`}>
              {isCurrent && (
                <span className="inline-block bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full mb-3">Current Plan</span>
              )}
              <h3 className="text-lg font-bold text-slate-800">{plan.label}</h3>
              <p className="text-3xl font-black text-slate-900 mt-1 mb-4">{plan.price}</p>
              <ul className="space-y-2 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="text-emerald-500 font-bold">✓</span> {f}
                  </li>
                ))}
              </ul>
              <button
                disabled={isCurrent || isChanging !== null}
                onClick={() => hasSubscription ? handleSelectPlan(plan.id) : handleNewSubscription(plan.id)}
                className={`w-full py-2.5 rounded-xl text-sm font-bold transition ${
                  isCurrent
                    ? 'bg-slate-100 text-slate-400 cursor-default'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isChanging ? 'Processing...' : isCurrent ? 'Current Plan' : hasSubscription ? 'Switch to this plan' : 'Get started'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Invoice history */}
      {billing?.invoices?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Payment History</h2>
          </div>
          <table className="w-full text-left">
            <thead><tr className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3 text-right">Amount</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Receipt</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {billing.invoices.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 text-slate-700">{new Date(inv.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right font-semibold text-slate-800">${inv.amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize ${inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {inv.pdf && <a href={inv.pdf} target="_blank" rel="noreferrer" className="text-indigo-600 text-sm font-medium hover:underline">Download</a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
