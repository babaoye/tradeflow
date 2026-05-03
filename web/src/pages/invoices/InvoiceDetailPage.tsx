import React, { useState, useEffect } from 'react';
import { invoicesApi, Invoice } from '../../api/invoices';
import { FiArrowLeft, FiSend, FiPrinter, FiCreditCard, FiClock, FiCheckCircle } from 'react-icons/fi';
import { Button } from '../../components/ui/Button';
import { format } from 'date-fns';

interface Props {
  invoiceId: string;
  onBack: () => void;
}

export default function InvoiceDetailPage({ invoiceId, onBack }: Props) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTemplate, setActiveTemplate] = useState<'modern' | 'traditional'>('modern');

  useEffect(() => {
    loadInvoice();
  }, [invoiceId]);

  const loadInvoice = async () => {
    setLoading(true);
    try {
      const res = await invoicesApi.getInvoiceById(invoiceId);
      if (res.success) setInvoice(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!window.confirm('Send this invoice to the customer via Email & SMS?')) return;
    try {
      await invoicesApi.sendInvoice(invoiceId);
      loadInvoice();
      alert('Invoice sent successfully');
    } catch (e) {
      alert('Failed to send');
    }
  };

  const handleRecordPayment = async () => {
    const amount = prompt('Enter payment amount:', String(invoice?.balanceDue));
    if (!amount) return;
    try {
      await invoicesApi.recordPayment(invoiceId, { amount: parseFloat(amount), paymentMethod: 'Manual' });
      loadInvoice();
    } catch (e) {
      alert('Failed to record payment');
    }
  };

  if (loading) return <div className="flex justify-center p-20"><ActivityIndicator /></div>; // Need to import or use a simple spinner
  if (!invoice) return <div>Invoce not found</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition"><FiArrowLeft size={20} /></button>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{invoice.invoiceNumber}</h1>
            <p className="text-slate-500 font-medium">Issued for {invoice.customer?.firstName} {invoice.customer?.lastName}</p>
          </div>
        </div>
        <div className="flex gap-3">
           <Button variant="secondary" onClick={() => window.print()}><FiPrinter className="mr-2" /> Print</Button>
           <Button variant="secondary" onClick={handleSend}><FiSend className="mr-2" /> Issue & Send</Button>
           {invoice.status !== 'paid' && (
              <Button onClick={handleRecordPayment} className="bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-100">
                <FiCreditCard className="mr-2" /> Record Payment
              </Button>
           )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Metrics */}
        <div className="lg:col-span-1 space-y-6">
           <div className="glass-card p-6 rounded-3xl bg-white border border-slate-100 shadow-xl space-y-6">
              <div>
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Payment Status</p>
                 <div className={`flex items-center gap-2 font-black ${invoice.status === 'paid' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {invoice.status === 'paid' ? <FiCheckCircle /> : <FiClock />}
                    <span className="uppercase">{invoice.status}</span>
                 </div>
              </div>
              <div className="pt-6 border-t border-slate-50">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">History</p>
                 <div className="space-y-4">
                    <div className="flex gap-3">
                       <div className="w-1 bg-indigo-500 rounded-full" />
                       <div>
                          <p className="text-xs font-bold text-slate-700">Issued</p>
                          <p className="text-[10px] text-slate-400 font-medium">{format(new Date(invoice.createdAt), 'MMM dd, HH:mm')}</p>
                       </div>
                    </div>
                    {invoice.sentAt && (
                       <div className="flex gap-3">
                          <div className="w-1 bg-emerald-500 rounded-full" />
                          <div>
                             <p className="text-xs font-bold text-slate-700">Sent to Client</p>
                             <p className="text-[10px] text-slate-400 font-medium">{format(new Date(invoice.sentAt), 'MMM dd, HH:mm')}</p>
                          </div>
                       </div>
                    )}
                 </div>
              </div>
           </div>

           <div className="p-6 bg-slate-900 rounded-3xl text-white shadow-2xl">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Trade Template</p>
              <div className="space-y-2">
                 <button onClick={() => setActiveTemplate('modern')} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition ${activeTemplate === 'modern' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'}`}>Modern Pro</button>
                 <button onClick={() => setActiveTemplate('traditional')} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition ${activeTemplate === 'traditional' ? 'bg-indigo-600' : 'bg-slate-800 hover:bg-slate-700'}`}>Classic Service</button>
              </div>
           </div>
        </div>

        {/* Invoice Body */}
        <div className="lg:col-span-3">
           {activeTemplate === 'modern' ? (
           <div className="bg-white rounded-[40px] shadow-2xl overflow-hidden border border-slate-100 min-h-[800px] flex flex-col p-12">
              {/* Modern Template Header */}
              <div className="flex justify-between items-start mb-16">
                 <div>
                    <div className="h-12 w-48 bg-slate-100 rounded-xl mb-4 animate-pulse flex items-center justify-center">
                       <span className="text-xs font-bold text-slate-400">BUSINESS LOGO</span>
                    </div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight">Invoice</h2>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[.3em] mt-2">{invoice.invoiceNumber}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-2">Billed To</p>
                    <p className="text-xl font-black text-slate-700">{invoice.customer?.firstName} {invoice.customer?.lastName}</p>
                    <p className="text-slate-400 text-sm font-medium">{invoice.customer?.address || 'Client Location'}</p>
                 </div>
              </div>
              {/* Line Items */}
              <div className="flex-1">
                 <div className="grid grid-cols-12 gap-4 border-b-2 border-slate-900 pb-4 mb-6 px-4">
                    <div className="col-span-7 text-[10px] font-black text-slate-900 uppercase tracking-widest">Service Description</div>
                    <div className="col-span-1 text-center text-[10px] font-black text-slate-900 uppercase tracking-widest">Qty</div>
                    <div className="col-span-2 text-right text-[10px] font-black text-slate-900 uppercase tracking-widest">Rate</div>
                    <div className="col-span-2 text-right text-[10px] font-black text-slate-900 uppercase tracking-widest">Amount</div>
                 </div>
                 {invoice.lineItems?.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-4 py-4 px-4 hover:bg-slate-50 transition rounded-2xl group">
                       <div className="col-span-7">
                          <p className="font-bold text-slate-900 uppercase text-xs">{item.description}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Service Execution ID: TF-{idx+100}</p>
                       </div>
                       <div className="col-span-1 text-center font-bold text-slate-700">{item.quantity}</div>
                       <div className="col-span-2 text-right font-bold text-slate-700">${Number(item.unitPrice).toLocaleString()}</div>
                       <div className="col-span-2 text-right font-black text-slate-900">${Number(item.amount).toLocaleString()}</div>
                    </div>
                 ))}
              </div>
              {/* Totals */}
              <div className="border-t-2 border-slate-900 pt-8 mt-12 flex justify-end">
                 <div className="w-72 space-y-4">
                    <div className="flex justify-between items-center text-sm">
                       <span className="font-bold text-slate-400 uppercase tracking-widest">Subtotal</span>
                       <span className="font-black text-slate-900">${Number(invoice.subtotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                       <span className="font-bold text-slate-400 uppercase tracking-widest">Tax</span>
                       <span className="font-black text-slate-900">${Number(invoice.taxAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="h-0.5 bg-slate-100" />
                    <div className="flex justify-between items-center">
                       <span className="font-bold text-slate-900 uppercase tracking-widest">Total USD</span>
                       <span className="text-3xl font-black text-slate-900">${Number(invoice.total).toLocaleString()}</span>
                    </div>
                    <div className="p-6 bg-indigo-600 rounded-3xl text-white shadow-2xl shadow-indigo-100 flex justify-between items-center">
                       <div>
                          <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest">Balance Due</p>
                          <p className="text-2xl font-black">${Number(invoice.balanceDue).toLocaleString()}</p>
                       </div>
                       <div className="p-3 bg-white/20 rounded-2xl"><FiCreditCard size={20} /></div>
                    </div>
                 </div>
              </div>
              <div className="mt-20 pt-8 border-t border-slate-50 text-center">
                 <p className="text-[10px] font-black text-slate-300 uppercase tracking-[.4em]">Thank you for your business</p>
              </div>
           </div>
           ) : (
           /* Classic Service Template */
           <div className="bg-white shadow-xl border border-slate-200 min-h-[800px] flex flex-col p-10 font-serif">
              <div className="border-b-4 border-slate-800 pb-6 mb-8 flex justify-between items-end">
                 <div>
                    <h2 className="text-3xl font-bold text-slate-900 tracking-tight">TAX INVOICE</h2>
                    <p className="text-slate-500 text-sm mt-1">{invoice.invoiceNumber}</p>
                 </div>
                 <div className="text-right text-sm text-slate-600">
                    <p><span className="font-semibold">Date:</span> {format(new Date(invoice.createdAt), 'dd MMM yyyy')}</p>
                    {invoice.dueDate && <p><span className="font-semibold">Due:</span> {format(new Date(invoice.dueDate), 'dd MMM yyyy')}</p>}
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
                 <div>
                    <p className="font-bold text-slate-800 uppercase text-xs tracking-widest mb-2">Bill To</p>
                    <p className="font-semibold text-slate-700">{invoice.customer?.firstName} {invoice.customer?.lastName}</p>
                    <p className="text-slate-500">{invoice.customer?.address || ''}</p>
                 </div>
              </div>
              <table className="w-full text-sm mb-8">
                 <thead>
                    <tr className="bg-slate-800 text-white">
                       <th className="text-left p-3">Description</th>
                       <th className="text-center p-3">Qty</th>
                       <th className="text-right p-3">Unit Price</th>
                       <th className="text-right p-3">Amount</th>
                    </tr>
                 </thead>
                 <tbody>
                    {invoice.lineItems?.map((item, idx) => (
                       <tr key={idx} className={idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                          <td className="p-3 text-slate-700">{item.description}</td>
                          <td className="p-3 text-center text-slate-700">{item.quantity}</td>
                          <td className="p-3 text-right text-slate-700">${Number(item.unitPrice).toLocaleString()}</td>
                          <td className="p-3 text-right font-semibold text-slate-900">${Number(item.amount).toLocaleString()}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
              <div className="flex justify-end">
                 <div className="w-64 text-sm space-y-2">
                    <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>${Number(invoice.subtotal).toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Tax</span><span>${Number(invoice.taxAmount || 0).toLocaleString()}</span></div>
                    <div className="flex justify-between border-t-2 border-slate-800 pt-2 font-bold text-base">
                       <span>Total</span><span>${Number(invoice.total).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-red-600 font-bold">
                       <span>Balance Due</span><span>${Number(invoice.balanceDue).toLocaleString()}</span>
                    </div>
                 </div>
              </div>
              <div className="mt-auto pt-8 border-t border-slate-200 text-xs text-slate-400 text-center">
                 Payment terms: {invoice.notes || 'Due on receipt'} — Thank you for your business.
              </div>
           </div>
           )}
        </div>
      </div>
    </div>
  );
}

const ActivityIndicator = () => (
  <div className="flex gap-1">
    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
  </div>
);
