import React, { useState, useEffect } from 'react';
import { FiPlus, FiFileText, FiSearch, FiCreditCard } from 'react-icons/fi';
import { format } from 'date-fns';
import InvoiceDetailPage from './InvoiceDetailPage';
import { invoicesApi as billingApi, Invoice as Bill } from '../../api/invoices';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const res = await billingApi.getInvoices();
      if (res.success) setInvoices(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const calculateMetrics = () => {
    const totalOutstanding = invoices.reduce((acc, inv) => acc + (inv.status !== 'paid' ? Number(inv.balanceDue) : 0), 0);
    const totalPaid = invoices.reduce((acc, inv) => acc + Number(inv.amountPaid), 0);
    return { totalOutstanding, totalPaid };
  };

  const metrics = calculateMetrics();

  if (selectedInvoiceId) return <InvoiceDetailPage invoiceId={selectedInvoiceId} onBack={() => { setSelectedInvoiceId(null); loadInvoices(); }} />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Invoicing & Payments</h1>
          <p className="text-slate-500 mt-1 font-medium">Manage your cash flow and track financial settlements.</p>
        </div>
        <div className="flex gap-4">
           <div className="text-right px-4 border-r border-slate-200">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Outstanding</p>
              <p className="text-xl font-black text-rose-600">${metrics.totalOutstanding.toLocaleString()}</p>
           </div>
           <div className="text-right px-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Collected</p>
              <p className="text-xl font-black text-emerald-600">${metrics.totalPaid.toLocaleString()}</p>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-wrap gap-4 items-center justify-between">
          <div className="relative flex-1 min-w-[300px]">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search invoices by ID, customer, or job..." 
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-[11px] font-bold uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-4">Invoice #</th>
                <th className="px-6 py-4">Customer / Job</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Issued Date</th>
                <th className="px-6 py-4 text-right">Total</th>
                <th className="px-6 py-4 text-right">Balance Due</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-400">Loading financials...</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-400">No invoices yet. Complete a job to generate one!</td></tr>
              ) : invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4 font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-700">{inv.customer?.firstName} {inv.customer?.lastName}</p>
                    <p className="text-xs text-slate-400">{inv.job?.title || 'General Service'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                      inv.status === 'overdue' ? 'bg-rose-100 text-rose-700' :
                      inv.status === 'sent' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-slate-500">
                    {format(new Date(inv.createdAt), 'MMM dd, yyyy')}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-slate-900">
                    ${Number(inv.total).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className={`font-black ${Number(inv.balanceDue) > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                      ${Number(inv.balanceDue).toLocaleString()}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => setSelectedInvoiceId(inv.id)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="View Detail"><FiFileText /></button>
                    {inv.status !== 'paid' && (
                       <button className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Record Payment"><FiCreditCard /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
