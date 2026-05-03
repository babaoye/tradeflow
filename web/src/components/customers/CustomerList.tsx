import React, { useState, useEffect } from 'react';
import { Customer, customersApi } from '../../api/customers';

interface Props {
  onSelectCustomer: (id: string) => void;
  onNewCustomer: () => void;
}

export default function CustomerList({ onSelectCustomer, onNewCustomer }: Props) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [filterArchived, setFilterArchived] = useState<'active' | 'archived' | 'all'>('active');
  const [filterBalance, setFilterBalance] = useState<'all' | 'outstanding'>('all');
  const [filterTag, setFilterTag] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCustomers();
  }, [filterArchived, filterBalance, filterTag]);

  const fetchCustomers = async (query = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set('search', query);
      if (filterArchived !== 'all') params.set('isArchived', String(filterArchived === 'archived'));
      if (filterBalance === 'outstanding') params.set('hasBalance', 'true');
      if (filterTag) params.set('tag', filterTag);
      const res = await customersApi.getCustomers(params.toString() ? `?${params.toString()}` : '');
      if (res.success) setCustomers(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCustomers(search);
  };

  // Collect all unique tags from loaded customers for the tag filter dropdown
  const allTags = Array.from(new Set(customers.flatMap((c) => c.tags ?? [])));

  return (
    <div className="glass-card rounded-2xl p-6 animate-fade-in shadow-xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Customers</h2>
        <button onClick={onNewCustomer} className="btn-primary">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
          Add Customer
        </button>
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex gap-2 flex-wrap">
        <div className="input-floating-wrapper flex-1 min-w-[200px]">
          <input
            type="text"
            className="input-floating w-full"
            placeholder="Search name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label className="input-floating-label">Search</label>
        </div>
        <button type="submit" className="btn-secondary px-4 py-2 rounded-xl">Search</button>
      </form>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap mb-6">
        {/* Archived filter */}
        <div className="flex rounded-xl overflow-hidden border border-slate-200 text-sm">
          {(['active', 'archived', 'all'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterArchived(v)}
              className={`px-3 py-1.5 font-medium capitalize transition ${
                filterArchived === v ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        {/* Balance filter */}
        <div className="flex rounded-xl overflow-hidden border border-slate-200 text-sm">
          {(['all', 'outstanding'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterBalance(v)}
              className={`px-3 py-1.5 font-medium capitalize transition ${
                filterBalance === v ? 'bg-red-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {v === 'outstanding' ? 'Has Balance' : 'All Balances'}
            </button>
          ))}
        </div>

        {/* Tag filter */}
        {allTags.length > 0 && (
          <select
            value={filterTag}
            onChange={(e) => setFilterTag(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm text-slate-600 bg-white focus:ring-2 focus:ring-indigo-400 outline-none"
          >
            <option value="">All Tags</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin-slow"></div></div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase text-sm tracking-wider">
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4 text-right">Balance</th>
                <th className="p-4">Tags</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-center text-slate-400">No customers found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr 
                    key={c.id} 
                    onClick={() => onSelectCustomer(c.id)}
                    className="border-b border-slate-50 hover:bg-indigo-50/50 cursor-pointer transition-colors"
                  >
                    <td className="p-4 font-medium text-slate-800">{c.firstName} {c.lastName}</td>
                    <td className="p-4 text-slate-600 text-sm">
                      <div>{c.email}</div>
                      <div>{c.phone}</div>
                    </td>
                    <td className="p-4 text-right">
                      <span className={`font-semibold ${c.outstandingBalance > 0 ? 'text-red-500' : 'text-slate-600'}`}>
                        ${Number(c.outstandingBalance).toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1 flex-wrap">
                        {c.tags?.map((tag, idx) => (
                          <span key={idx} className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full">{tag}</span>
                        ))}
                      </div>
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
