import React, { useState, useEffect } from 'react';
import { quotesApi, Quote } from '../../api/quotes';
import { FiPlus, FiSend, FiFileText, FiTrash2, FiSearch, FiFilter } from 'react-icons/fi';
import { Button } from '../../components/ui/Button';
import { format } from 'date-fns';
import QuoteForm from './QuoteForm';

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | undefined>();

  useEffect(() => {
    loadQuotes();
  }, []);

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const res = await quotesApi.getQuotes();
      if (res.success) setQuotes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedQuote(undefined);
    setShowForm(true);
  };

  const handleEdit = (quote: Quote) => {
    setSelectedQuote(quote);
    setShowForm(true);
  };

  const handleSend = async (id: string) => {
     if (!window.confirm('Send this quote to the customer via Email & SMS?')) return;
     try {
        await quotesApi.sendQuote(id);
        loadQuotes();
     } catch (e) {
        alert('Failed to send quote');
     }
  };

  if (showForm) return <QuoteForm quote={selectedQuote} onComplete={() => { setShowForm(false); loadQuotes(); }} onCancel={() => setShowForm(false)} />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Quotes & Estimates</h1>
          <p className="text-slate-500 mt-1 font-medium">Generate professional tiered options for your customers.</p>
        </div>
        <Button onClick={handleCreate} className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200">
          <FiPlus className="mr-2" /> New Quote
        </Button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-wrap gap-4 items-center justify-between">
          <div className="relative flex-1 min-w-[300px]">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search quotes by number or customer..." 
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
            />
          </div>
          <div className="flex gap-2">
            <button className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition text-slate-600"><FiFilter /></button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-[11px] font-bold uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-4">Quote #</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Options</th>
                <th className="px-6 py-4 text-right">Total (Base)</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-slate-400">Loading quotes...</td></tr>
              ) : quotes.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-slate-400">No quotes found. Start by creating one!</td></tr>
              ) : quotes.map((quote) => (
                <tr key={quote.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4 font-bold text-slate-900">{quote.quoteNumber}</td>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-700">{quote.customer?.firstName} {quote.customer?.lastName}</p>
                    <p className="text-xs text-slate-400">{quote.title || 'General Estimate'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      quote.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' :
                      quote.status === 'sent' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {quote.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1">
                      {quote.lineItems?.options?.map((opt, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full ${opt.isRecommended ? 'bg-indigo-500' : 'bg-slate-300'}`} title={opt.name} />
                      ))}
                      <span className="text-xs text-slate-400 ml-1">{quote.lineItems?.options?.length || 0} packages</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-slate-900">
                    ${Number(quote.total).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => handleSend(quote.id)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="Send SMS/Email"><FiSend /></button>
                    <button onClick={() => handleEdit(quote)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"><FiFileText /></button>
                    <button className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition invisible group-hover:visible"><FiTrash2 /></button>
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
