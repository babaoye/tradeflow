import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { jobsApi, Job } from '../../api/jobs';
import { customersApi, Customer } from '../../api/customers';
import axios from 'axios';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  status: z.enum(['unscheduled', 'scheduled', 'in_progress', 'on_hold', 'completed', 'cancelled']),
  jobType: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  totalCost: z.coerce.number().optional().default(0),
  estimatedMargin: z.coerce.number().optional().default(0),
  isRecurring: z.boolean().optional().default(false),
  recurrenceRule: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  job?: Job; // if edit
  onComplete: () => void;
  onCancel: () => void;
}

export default function JobForm({ job, onComplete, onCancel }: Props) {
  const isEdit = !!job;
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showBI, setShowBI] = useState(false);
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: job?.title || '',
      description: job?.description || '',
      customerId: job?.customerId || '',
      status: job?.status || 'unscheduled',
      jobType: job?.jobType || '',
      address: job?.address || '',
      city: job?.city || '',
      state: job?.state || '',
      totalCost: Number(job?.totalCost || 0),
      estimatedMargin: Number(job?.estimatedMargin || 0),
      isRecurring: job?.isRecurring || false,
      recurrenceRule: job?.recurrenceRule || '0 0 * * *', // Default daily
    }
  });

  useEffect(() => {
    customersApi.getCustomers().then(res => {
      if (res.success) setCustomers(res.data);
    });
  }, []);

  const runAIClassification = async () => {
    const desc = watch('description');
    if (!desc) return alert('Please enter a description first');
    setIsAIProcessing(true);
    try {
      const res = await axios.post('/api/v1/ai/classify', { text: desc });
      if (res.data) {
        setValue('jobType', res.data.trade);
        setValue('status', res.data.priority === 'high' ? 'scheduled' : 'unscheduled');
        alert(`AI Suggestions: Trade detected as ${res.data.trade}. Priority: ${res.data.priority}`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAIProcessing(false);
    }
  };

  const [duplicateWarning, setDuplicateWarning] = useState<{ count: number; jobs: any[] } | null>(null);

  const onSubmit = async (data: FormData) => {
    try {
      if (isEdit) {
        await jobsApi.updateJob(job!.id, {
          ...data,
          recurrenceActive: data.isRecurring ? true : false
        });
        onComplete();
      } else if (!duplicateWarning) {
        const dupRes = await jobsApi.checkDuplicate(data);
        if (dupRes.success && dupRes.data.duplicates.length > 0) {
          setDuplicateWarning({ count: dupRes.data.duplicates.length, jobs: dupRes.data.duplicates });
          return;
        }
        await performSave(data);
      } else {
        await performSave(data);
      }
    } catch (e) {
      console.error(e);
      alert('Error saving job');
    }
  };

  const performSave = async (data: FormData) => {
    await jobsApi.createJob({
      ...data,
      recurrenceActive: data.isRecurring ? true : false
    });
    onComplete();
  };

  return (
    <div className="glass-card rounded-2xl p-6 animate-scale-in max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-brand"></div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">{isEdit ? 'Edit Job' : 'New Job'}</h2>
      
      {duplicateWarning && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl animate-shake">
           <div className="flex items-center gap-3 text-amber-800 mb-2">
              <span className="text-xl">⚠️</span>
              <p className="font-bold">Potential Duplicate Detected</p>
           </div>
           <p className="text-sm text-amber-700 mb-4">
             We found {duplicateWarning.count} active jobs for this customer with similar details. 
             Would you like to continue or cancel?
           </p>
           <div className="flex gap-3">
              <button type="button" onClick={() => setDuplicateWarning(null)} className="px-4 py-2 bg-amber-100 text-amber-800 rounded-lg text-sm font-bold hover:bg-amber-200 transition">View Existing</button>
              <button type="button" onClick={handleSubmit(performSave)} className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold hover:bg-amber-700 transition">Create Duplicate</button>
           </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        
        <div className="input-floating-wrapper">
          <input {...register('title')} className={`input-floating ${errors.title ? 'input-error' : ''}`} placeholder="Job Title" />
          <label className="input-floating-label">Job Title</label>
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

        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <select {...register('status')} className="input-floating">
              <option value="unscheduled">Unscheduled</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <label className="input-floating-label">Status</label>
          </div>
          <div className="input-floating-wrapper">
            <input {...register('jobType')} className="input-floating" placeholder="Job Type (e.g. Repair, Install)" />
            <label className="input-floating-label">Job Type</label>
          </div>
        </div>

        <div className="input-floating-wrapper">
          <textarea {...register('description')} className="input-floating min-h-[100px] resize-y" placeholder="Job Description" />
          <label className="input-floating-label">Description</label>
          <button 
            type="button"
            onClick={runAIClassification}
            disabled={isAIProcessing}
            className="absolute right-3 bottom-3 p-2 bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-200 transition-all flex items-center gap-1"
          >
            {isAIProcessing ? 'Thinking...' : '✨ AI Suggest'}
          </button>
        </div>

        <div className="input-floating-wrapper">
          <input {...register('address')} className="input-floating" placeholder="Job Site Address" />
          <label className="input-floating-label">Job Site Address</label>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <input {...register('city')} className="input-floating" placeholder="City" />
            <label className="input-floating-label">City</label>
          </div>
          <div className="input-floating-wrapper">
            <input {...register('state')} className="input-floating" placeholder="State/Region" />
            <label className="input-floating-label">State/Region</label>
          </div>
        </div>

        <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-indigo-900 uppercase tracking-widest">Job Automation</h3>
              <p className="text-[10px] text-indigo-500 font-bold uppercase mt-1">Multi-visit logic</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" {...register('isRecurring')} className="sr-only peer" />
              <div className="w-11 h-6 bg-indigo-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>
          
          {watch('isRecurring') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-4 duration-300">
              <div className="input-floating-wrapper">
                <select {...register('recurrenceRule')} className="input-floating bg-white">
                  <option value="0 0 * * *">Daily Service</option>
                  <option value="0 0 * * 1">Weekly Visit</option>
                  <option value="0 0 1 * *">Monthly Inspection</option>
                </select>
                <label className="input-floating-label">Frequency</label>
              </div>
              <div className="bg-indigo-600/5 p-4 rounded-xl flex items-center justify-center">
                 <p className="text-xs text-indigo-700 font-medium text-center italic">
                   System will automatically clone and dispatch this job based on selected interval.
                 </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <h3 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Business Intelligence</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="input-floating-wrapper">
              <input type="number" step="0.01" {...register('totalCost')} className="input-floating" placeholder="Estimated Cost ($)" />
              <label className="input-floating-label">Estimated Cost ($)</label>
            </div>
            <div className="input-floating-wrapper">
              <input type="number" step="0.01" {...register('estimatedMargin')} className="input-floating" placeholder="Target Profit ($)" />
              <label className="input-floating-label">Target Profit ($)</label>
            </div>
          </div>
        </div>

        <div className="pt-6 flex justify-end gap-4 border-t border-slate-100">
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Job'}
          </button>
        </div>
      </form>
    </div>
  );
}
