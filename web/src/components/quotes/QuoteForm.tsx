import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { quotesApi, Quote } from '../../api/quotes';
import { customersApi, Customer } from '../../api/customers';

const lineItemSchema = z.object({
  description: z.string().min(1, 'Description required'),
  quantity: z.coerce.number().min(0.01),
  unitPrice: z.coerce.number().min(0),
  costPrice: z.coerce.number().min(0).optional().default(0),
});

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  description: z.string().optional(),
  status: z.enum(['draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired']),
  lineItems: z.array(lineItemSchema).min(1, 'At least one line item required'),
});

type FormData = z.infer<typeof schema>;

interface Props {
  quote?: Quote;
  onComplete: () => void;
  onCancel: () => void;
}

export default function QuoteForm({ quote, onComplete, onCancel }: Props) {
  const isEdit = !!quote;
  const [customers, setCustomers] = useState<Customer[]>([]);

  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: quote?.title || 'Estimate',
      customerId: quote?.customerId || '',
      description: quote?.description || '',
      status: quote?.status || 'draft',
      lineItems: quote?.lineItems?.length ? quote.lineItems : [{ description: '', quantity: 1, unitPrice: 0, costPrice: 0 }],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lineItems'
  });

  const watchLineItems = watch('lineItems');
  const subtotal = watchLineItems.reduce((acc, current) => acc + (current.quantity || 0) * (current.unitPrice || 0), 0);
  const totalCost = watchLineItems.reduce((acc, current) => acc + (current.quantity || 0) * (current.costPrice || 0), 0);
  const total = subtotal;
  const grossProfit = total - totalCost;
  const marginPercentage = total > 0 ? (grossProfit / total) * 100 : 0;

  useEffect(() => {
    customersApi.getCustomers().then(res => {
      if (res.success) setCustomers(res.data);
    });
  }, []);

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        subtotal,
        total,
        // attach unique ids to new line items
        lineItems: data.lineItems.map(li => ({
          ...li,
          id: `li-${Date.now()}-${Math.random()}`,
          amount: (li.quantity * li.unitPrice)
        }))
      };

      if (isEdit) {
        await quotesApi.updateQuote(quote!.id, payload);
      } else {
        await quotesApi.createQuote(payload);
      }
      onComplete();
    } catch (e) {
      console.error(e);
      alert('Error saving quote');
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 animate-scale-in max-w-4xl mx-auto shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-brand"></div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">{isEdit ? 'Edit Quote' : 'New Quote'}</h2>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Core Info */}
        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <input {...register('title')} className={`input-floating ${errors.title ? 'input-error' : ''}`} placeholder="Quote Title" />
            <label className="input-floating-label">Quote Title</label>
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>

          <div className="input-floating-wrapper">
            <select {...register('customerId')} className={`input-floating ${errors.customerId ? 'input-error' : ''}`}>
              <option value="">Select Customer...</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
              ))}
            </select>
            <label className="input-floating-label">Customer</label>
            {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <select {...register('status')} className="input-floating">
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="viewed">Viewed</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
            <label className="input-floating-label">Status</label>
          </div>
        </div>

        <div className="input-floating-wrapper">
          <textarea {...register('description')} className="input-floating min-h-[80px]" placeholder="Summary / Description" />
          <label className="input-floating-label">Description</label>
        </div>

        {/* Line Items Builder */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 shadow-inner">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-lg">Line Items</h3>
            <button 
              type="button" 
              onClick={() => append({ description: '', quantity: 1, unitPrice: 0, costPrice: 0 })}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
            >
              + Add Item
            </button>
          </div>

          {errors.lineItems && <p className="text-red-500 text-xs mb-4">{errors.lineItems.message}</p>}

          <div className="space-y-3">
            {fields.map((item, index) => (
              <div key={item.id} className="flex items-start gap-4 p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                <div className="flex-1">
                  <input 
                    {...register(`lineItems.${index}.description`)} 
                    className="w-full text-slate-800 placeholder-slate-400 font-medium focus:outline-none focus:text-indigo-600 bg-transparent" 
                    placeholder="Item description..."
                  />
                  {errors.lineItems?.[index]?.description && <p className="text-red-500 text-xs mt-1">{errors.lineItems[index]?.description?.message}</p>}
                </div>
                
                <div className="w-24 text-center">
                  <span className="text-xs text-slate-400 block mb-1">Qty</span>
                  <input 
                    type="number" step="any"
                    {...register(`lineItems.${index}.quantity`)} 
                    className="w-full text-center font-semibold bg-slate-100 rounded p-1 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                
                <div className="w-28 text-center text-slate-600">
                  <span className="text-xs text-slate-400 block mb-1">Price</span>
                  <div className="flex items-center">
                    <span className="mr-1">$</span>
                    <input 
                      type="number" step="0.01"
                      {...register(`lineItems.${index}.unitPrice`)} 
                      className="w-full text-right font-semibold bg-slate-100 rounded p-1 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="w-28 text-center text-slate-500">
                  <span className="text-xs text-slate-400 block mb-1">Cost</span>
                  <div className="flex items-center">
                    <span className="mr-1">$</span>
                    <input 
                      type="number" step="0.01"
                      {...register(`lineItems.${index}.costPrice`)} 
                      className="w-full text-right font-medium bg-slate-50 rounded p-1 focus:ring-2 focus:ring-indigo-500 focus:outline-none border border-slate-200"
                    />
                  </div>
                </div>

                <div className="w-32 text-right">
                  <span className="text-xs text-slate-400 block mb-1">Total</span>
                  <div className="font-bold text-slate-800 py-1">
                    ${((watchLineItems[index]?.quantity || 0) * (watchLineItems[index]?.unitPrice || 0)).toFixed(2)}
                  </div>
                </div>

                <button 
                  type="button" 
                  onClick={() => remove(index)}
                  className="mt-5 text-slate-400 hover:text-red-500 p-1"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <div className="text-right w-64 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between mb-2 text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2 text-slate-500 text-sm italic">
                <span>Total Cost</span>
                <span>-${totalCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2 text-emerald-600 font-semibold text-sm">
                <span>Gross Profit</span>
                <span>${grossProfit.toFixed(2)} ({marginPercentage.toFixed(1)}%)</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-slate-800 mt-2 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex justify-end gap-4 border-t border-slate-100">
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Estimate'}
          </button>
        </div>
      </form>
    </div>
  );
}
