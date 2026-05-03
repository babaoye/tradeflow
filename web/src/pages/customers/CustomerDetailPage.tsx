import React, { useState, useEffect } from 'react';
import { Customer, customersApi } from '../../api/customers';

interface Props {
  id: string;
  onBack: () => void;
  onEdit: () => void;
}

export default function CustomerDetailPage({ id, onBack, onEdit }: Props) {
  const [customer, setCustomer] = useState<Customer & { jobs?: any[], invoices?: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingSeasonalActive, setTogglingSeasonalActive] = useState(false);

  useEffect(() => {
    fetchCustomer();
  }, [id]);

  const fetchCustomer = async () => {
    try {
      const res = await customersApi.getCustomerById(id);
      if (res.success) setCustomer(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSeasonal = async () => {
    if (!customer) return;
    setTogglingSeasonalActive(true);
    try {
      await customersApi.updateCustomer(customer.id, { seasonalActive: !customer.seasonalActive });
      setCustomer({ ...customer, seasonalActive: !customer.seasonalActive });
    } catch (e) {
      console.error(e);
    } finally {
      setTogglingSeasonalActive(false);
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin-slow"></div></div>;
  }

  if (!customer) {
    return <div className="p-8 text-center text-slate-500">Customer not found</div>;
  }

  return (
    <div className="glass-card rounded-2xl p-6 animate-fade-in space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-slate-100 pb-6">
        <div>
          <button onClick={onBack} className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold mb-4 inline-flex items-center">
            &larr; Back to Customers
          </button>
          <h2 className="text-3xl font-bold text-slate-800">{customer.firstName} {customer.lastName}</h2>
          <div className="flex gap-2 mt-2 flex-wrap">
            {customer.tags?.map((tag, idx) => (
              <span key={idx} className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full">{tag}</span>
            ))}
          </div>
        </div>
        <div className="text-right">
          <p className="text-slate-500 text-sm uppercase tracking-wide font-semibold">Outstanding Balance</p>
          <p className={`text-3xl font-bold ${customer.outstandingBalance > 0 ? 'text-red-500' : 'text-slate-800'}`}>
            ${Number(customer.outstandingBalance).toFixed(2)}
          </p>
          <button onClick={onEdit} className="btn-secondary mt-4 px-4 py-2 text-sm">Edit Profile</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact Info */}
        <div className="space-y-4 bg-slate-50 p-6 rounded-xl border border-slate-100">
          <h3 className="font-bold text-slate-800 text-lg">Contact Details</h3>
          <p className="text-slate-600"><span className="font-semibold w-24 inline-block">Email:</span> {customer.email || 'N/A'}</p>
          <p className="text-slate-600"><span className="font-semibold w-24 inline-block">Phone:</span> {customer.phone || 'N/A'}</p>
          <p className="text-slate-600"><span className="font-semibold w-24 inline-block">Address:</span> {customer.address || 'N/A'}</p>
          <p className="text-slate-600"><span className="font-semibold w-24 inline-block">City:</span> {customer.city}, {customer.state} {customer.postalCode}</p>
          {/* Seasonal Active Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div>
              <p className="font-semibold text-slate-700 text-sm">Seasonal Service</p>
              <p className="text-xs text-slate-400">Include in seasonal job campaigns</p>
            </div>
            <button
              onClick={handleToggleSeasonal}
              disabled={togglingSeasonalActive}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                customer.seasonalActive ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  customer.seasonalActive ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Quick Stats or Notes */}
        <div className="space-y-4 bg-slate-50 p-6 rounded-xl border border-slate-100">
          <h3 className="font-bold text-slate-800 text-lg">Notes</h3>
          <p className="text-slate-600 whitespace-pre-wrap">{customer.notes || 'No notes available.'}</p>
        </div>
      </div>

      {/* Job History */}
      <div>
        <h3 className="font-bold text-slate-800 text-xl border-b border-slate-100 pb-2 mb-4">Job History</h3>
        {(!customer.jobs || customer.jobs.length === 0) ? (
          <p className="text-slate-500">No jobs found for this customer.</p>
        ) : (
          <div className="space-y-3">
            {customer.jobs.map((job) => (
              <div key={job.id} className="flex justify-between items-center bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <h4 className="font-semibold text-slate-800">{job.title}</h4>
                  <p className="text-sm text-slate-500">{new Date(job.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${job.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {job.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
