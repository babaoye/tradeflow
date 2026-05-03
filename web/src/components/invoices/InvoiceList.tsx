import React, { useState, useEffect } from 'react';
import { Invoice, invoicesApi } from '../../api/invoices';

interface Props {
  onSelectInvoice: (id: string) => void;
}

export default function InvoiceList({ onSelectInvoice }: Props) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoices();
  }, [statusFilter]);

  const fetchInvoices = async (query = '') => {
    setLoading(true);
    try {
      const filters: any = {};
      if (query) filters.search = query;
      if (statusFilter) filters.status = statusFilter;
      const res = await invoicesApi.getInvoices(filters);
      if (res.success) setInvoices(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInvoices(search);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'partial': return 'bg-blue-100 text-blue-800';
      case 'sent': return 'bg-purple-100 text-purple-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-slate-200 text-slate-600';
      default: return 'bg-orange-100 text-orange-800'; // Draft
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 animate-slide-up shadow-xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Invoices</h2>
        {/* We generally generate invoices from jobs, so there's no native "Add Invoice" button, but we might want one later */}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <form onSubmit={handleSearch} className="flex-1 relative flex gap-2">
          <div className="input-floating-wrapper w-full max-w-md">
            <input
              type="text"
              className="input-floating w-full"
              placeholder="Search invoice number or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <label className="input-floating-label">Search Invoices</label>
          </div>
          <button type="submit" className="btn-secondary px-4 py-2">Search</button>
        </form>
        
        <div className="sm:w-48">
          <select 
            className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="partial">Partial Payment</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-8"><div className="w-8 h-8 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin-slow"></div></div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase text-sm tracking-wider">
                <th className="p-4">Invoice #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Balance Due</th>
                <th className="p-4">Created Date</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr><td colSpan={5} className="p-4 text-center text-slate-400">No invoices found.</td></tr>
              ) : (
                invoices.map((inv) => (
                  <tr 
                    key={inv.id} 
                    onClick={() => onSelectInvoice(inv.id)}
                    className="border-b border-slate-50 hover:bg-indigo-50/50 cursor-pointer transition-colors"
                  >
                    <td className="p-4 font-bold text-indigo-600">{inv.invoiceNumber}</td>
                    <td className="p-4 font-medium text-slate-800">
                      {inv.customer?.firstName} {inv.customer?.lastName}
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getStatusColor(inv.status)}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className={`font-bold ${inv.balanceDue > 0 ? 'text-red-500' : 'text-slate-500'}`}>
                        ${Number(inv.balanceDue).toFixed(2)}
                      </div>
                      <div className="text-xs text-slate-400">of ${Number(inv.total).toFixed(2)} total</div>
                    </td>
                    <td className="p-4 text-slate-500">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
