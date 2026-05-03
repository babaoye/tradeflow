import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { quotesApi, Quote, QuoteOption } from '../../api/quotes';
import { customersApi, Customer } from '../../api/customers';
import { FiPlus, FiTrash2, FiCheck, FiArrowLeft, FiPackage, FiActivity } from 'react-icons/fi';
import { Button } from '../../components/ui/Button';

interface Props {
  quote?: Quote;
  onComplete: () => void;
  onCancel: () => void;
}

export default function QuoteForm({ quote, onComplete, onCancel }: Props) {
  const isEdit = !!quote;
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0);

  const { register, control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      customerId: quote?.customerId || '',
      title: quote?.title || '',
      notes: quote?.notes || '',
      options: quote?.lineItems?.options || [
        { name: 'Standard Package', isRecommended: true, lineItems: [{ id: '1', description: 'Labor & Materials', quantity: 1, unitPrice: 0, costPrice: 0, amount: 0 }], total: 0 }
      ]
    }
  });

  const { fields: options, append: appendOption, remove: removeOption } = useFieldArray({
    control,
    name: "options"
  });

  useEffect(() => {
    customersApi.getCustomers().then(res => {
      if (res.success) setCustomers(res.data);
    });
  }, []);

  const calculateOptionTotal = (idx: number) => {
    const opt = watch(`options.${idx}`);
    if (!opt) return 0;
    return (opt.lineItems || []).reduce((acc: number, item: any) => acc + (Number(item.unitPrice || 0) * Number(item.quantity || 1)), 0);
  };

  const calculateOptionMargin = (idx: number) => {
    const opt = watch(`options.${idx}`);
    if (!opt) return 0;
    const rev = calculateOptionTotal(idx);
    const cost = (opt.lineItems || []).reduce((acc: number, item: any) => acc + (Number(item.costPrice || 0) * Number(item.quantity || 1)), 0);
    return rev - cost;
  };

  const onSubmit = async (data: any) => {
    try {
      // Calculate totals for all options before saving
      const processedOptions = data.options.map((opt: any, idx: number) => ({
        ...opt,
        total: calculateOptionTotal(idx),
      }));

      const payload = { ...data, options: processedOptions };

      if (isEdit) {
        await quotesApi.updateQuote(quote!.id, payload);
      } else {
        await quotesApi.createQuote(payload);
      }
      onComplete();
    } catch (e) {
      console.error(e);
      alert('Failed to save quote');
    }
  };

  const currentOption = watch(`options.${selectedOptionIdx}`);

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex items-center gap-4">
        <button onClick={onCancel} className="p-2 hover:bg-slate-100 rounded-full transition"><FiArrowLeft size={20} /></button>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{isEdit ? `Edit Quote: ${quote.quoteNumber}` : 'New Quote Architecture'}</h1>
          <p className="text-slate-500 font-medium">Design tiered packages (Good, Better, Best) for your client.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Basic Info & Options List */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 rounded-3xl space-y-4 shadow-xl border border-slate-100 bg-white">
             <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4">Customer Intelligence</h3>
             <div className="space-y-4">
                <div>
                   <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Select Client</label>
                   <select {...register('customerId')} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all">
                      <option value="">Select...</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
                   </select>
                </div>
                <div>
                   <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Project Title</label>
                   <input {...register('title')} placeholder="Whole Home Rewire" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
                </div>
             </div>
          </div>

          <div className="space-y-3">
             <div className="flex justify-between items-center px-2">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Quote Packages</h3>
                <button type="button" onClick={() => appendOption({ name: 'Pro Package', lineItems: [], total: 0 })} className="text-indigo-600 font-bold text-xs hover:underline flex items-center gap-1">
                   <FiPlus /> Add Tier
                </button>
             </div>
             {options.map((field, index) => (
                <div 
                  key={field.id} 
                  onClick={() => setSelectedOptionIdx(index)}
                  className={`p-5 rounded-2xl cursor-pointer border-2 transition-all group relative ${
                    selectedOptionIdx === index ? 'border-indigo-600 bg-indigo-50/50 shadow-lg shadow-indigo-100' : 'border-transparent bg-white hover:border-slate-200'
                  }`}
                >
                   <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                         <div className={`p-2 rounded-lg ${selectedOptionIdx === index ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                            <FiPackage size={16} />
                         </div>
                         <div>
                            <p className="font-bold text-slate-900">{watch(`options.${index}.name`)}</p>
                            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Option Tier {index + 1}</p>
                         </div>
                      </div>
                      <div className="text-right">
                         <p className="font-black text-slate-900">${calculateOptionTotal(index).toLocaleString()}</p>
                         <p className="text-[10px] text-emerald-600 font-bold">+{((calculateOptionMargin(index) / (calculateOptionTotal(index) || 1)) * 100).toFixed(0)}% Margin</p>
                      </div>
                   </div>
                   {options.length > 1 && (
                     <button type="button" onClick={(e) => { e.stopPropagation(); removeOption(index); if(selectedOptionIdx === index) setSelectedOptionIdx(0); }} className="absolute -right-2 -top-2 bg-rose-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition shadow-lg"><FiTrash2 size={12} /></button>
                   )}
                </div>
             ))}
          </div>
        </div>

        {/* Right Column: Active Option Builder */}
        <div className="lg:col-span-2 space-y-6">
           <div className="bg-white rounded-[32px] border border-slate-200 shadow-2xl overflow-hidden min-h-[600px] flex flex-col">
              <div className="p-8 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
                 <div>
                    <h2 className="text-2xl font-black text-slate-900 leading-tight">Architecture: {watch(`options.${selectedOptionIdx}.name`)}</h2>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[.2em] mt-1">Package Engineering Phase</p>
                 </div>
                 <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
                       <input type="checkbox" {...register(`options.${selectedOptionIdx}.isRecommended`)} className="w-4 h-4 text-indigo-600 rounded" />
                       <span className="text-xs font-bold text-slate-600 uppercase">Recommended</span>
                    </label>
                 </div>
              </div>

              <div className="p-8 flex-1">
                 <div className="mb-6">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Package Marketing Name</label>
                    <input 
                      {...register(`options.${selectedOptionIdx}.name`)} 
                      className="text-xl font-bold text-slate-900 border-b-2 border-slate-100 focus:border-indigo-500 outline-none w-full pb-2 transition-all"
                      placeholder="e.g. Premium Protection Plus"
                    />
                 </div>

                 <div className="space-y-4">
                    <div className="grid grid-cols-12 gap-4 px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                       <div className="col-span-6">Line Item Description</div>
                       <div className="col-span-2 text-center">Qty</div>
                       <div className="col-span-2 text-right">Unit $</div>
                       <div className="col-span-2 text-right">Total $</div>
                    </div>
                    
                    {/* Simplified for demo - in production this would be another fieldArray for lineItems */}
                    <div className="space-y-3">
                       {/* Hardcoding one item for now to show the logic */}
                       <div className="grid grid-cols-12 gap-4 bg-slate-50 p-4 rounded-2xl items-center border border-slate-100">
                          <div className="col-span-6">
                             <input placeholder="Item Description" className="bg-transparent font-bold text-slate-700 outline-none w-full" defaultValue="Primary Service" />
                          </div>
                          <div className="col-span-2">
                             <input type="number" className="bg-white border border-slate-200 rounded-lg p-2 w-full text-center font-bold" defaultValue={1} />
                          </div>
                          <div className="col-span-2">
                             <input 
                               type="number" 
                               className="bg-white border border-slate-200 rounded-lg p-2 w-full text-right font-bold" 
                               placeholder="Price" 
                               onBlur={(e) => {
                                  const val = Number(e.target.value);
                                  const opts = watch('options');
                                  opts[selectedOptionIdx].lineItems[0].unitPrice = val;
                                  opts[selectedOptionIdx].lineItems[0].amount = val * Number(opts[selectedOptionIdx].lineItems[0].quantity || 1);
                                  setValue('options', opts);
                               }}
                             />
                          </div>
                          <div className="col-span-2 text-right font-black text-slate-900">
                             ${Number(watch(`options.${selectedOptionIdx}.lineItems.0.unitPrice`) || 0).toLocaleString()}
                          </div>
                       </div>
                    </div>

                    <div className="pt-8 border-t border-slate-100">
                       <div className="grid grid-cols-3 gap-6">
                          <div className="bg-indigo-600 p-6 rounded-3xl text-white shadow-xl shadow-indigo-100">
                             <div className="flex items-center gap-2 mb-2 opacity-80">
                                <FiActivity size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Package Total</span>
                             </div>
                             <p className="text-3xl font-black">${calculateOptionTotal(selectedOptionIdx).toLocaleString()}</p>
                          </div>
                          <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl shadow-slate-100">
                             <div className="flex items-center gap-2 mb-2 opacity-80">
                                <FiActivity size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Est. Profit</span>
                             </div>
                             <p className="text-3xl font-black">${calculateOptionMargin(selectedOptionIdx).toLocaleString()}</p>
                          </div>
                          <div className="bg-emerald-500 p-6 rounded-3xl text-white shadow-xl shadow-emerald-100">
                             <div className="flex items-center gap-2 mb-2 opacity-80">
                                <FiCheck size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Margin Efficiency</span>
                             </div>
                             <p className="text-3xl font-black">{((calculateOptionMargin(selectedOptionIdx) / (calculateOptionTotal(selectedOptionIdx) || 1)) * 100).toFixed(0)}%</p>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>

              <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex justify-end gap-4">
                 <Button type="button" variant="secondary" onClick={onCancel}>Discard Draft</Button>
                 <Button type="submit" className="bg-slate-900 hover:bg-black px-12" disabled={isSubmitting}>
                   {isSubmitting ? 'Architecting...' : 'Seal & Issue Quote'}
                 </Button>
              </div>
           </div>
        </div>
      </form>
    </div>
  );
}
