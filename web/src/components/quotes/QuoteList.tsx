import React, { useState, useEffect } from 'react';
import { Quote, quotesApi } from '../../api/quotes';

interface Props {
  onSelectQuote: (id: string) => void;
  onNewQuote: () => void;
}

export default function QuoteList({ onSelectQuote, onNewQuote }: Props) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuotes();
  }, [statusFilter]);

  const fetchQuotes = async (query = '') => {
    setLoading(true);
    try {
      const filters: any = {};
      if (query) filters.search = query;
      if (statusFilter) filters.status = statusFilter;
      const res = await quotesApi.getQuotes(filters);
      if (res.success) setQuotes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQuotes(search);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'viewed': return 'bg-purple-100 text-purple-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-slate-200 text-slate-600';
      default: return 'bg-orange-100 text-orange-800'; // Draft
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 animate-slide-up shadow-xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Quotes & Estimates</h2>
        <button onClick={onNewQuote} className="btn-primary">
          Create Quote
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <form onSubmit={handleSearch} className="flex-1 relative flex gap-2">
          <div className="input-floating-wrapper w-full max-w-md">
            <input
              type="text"
              className="input-floating w-full"
              placeholder="Search quote title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <label className="input-floating-label">Search Quotes</label>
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
            <option value="viewed">Viewed</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="expired">Expired</option>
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
                <th className="p-4">Title / Customer</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Margin</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4">Created Date</th>
              </tr>
            </thead>
            <tbody>
              {quotes.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-center text-slate-400">No quotes found.</td></tr>
              ) : (
                quotes.map((q) => (
                  <tr 
                    key={q.id} 
                    onClick={() => onSelectQuote(q.id)}
                    className="border-b border-slate-50 hover:bg-indigo-50/50 cursor-pointer transition-colors"
                  >
                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{q.title}</div>
                      <div className="text-sm text-slate-500">{q.customer?.firstName} {q.customer?.lastName}</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getStatusColor(q.status)}`}>
                        {q.status}
                      </span>
                    </td>
                    <td className="p-4 text-right font-medium">
                      <span className={`${Number(q.estimatedMargin || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        ${Number(q.estimatedMargin || 0).toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4 text-right font-bold text-slate-800">
                      ${Number(q.total).toFixed(2)}
                    </td>
                    <td className="p-4 text-slate-500">
                      {new Date(q.createdAt).toLocaleDateString()}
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
