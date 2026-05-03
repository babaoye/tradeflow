import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { customersApi, Customer } from '../../api/customers';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  tags: z.string().optional(),
  seasonalActive: z.boolean().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  customer?: Customer; // if edit
  onComplete: () => void;
  onCancel: () => void;
}

export default function CustomerForm({ customer, onComplete, onCancel }: Props) {
  const isEdit = !!customer;
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: customer?.firstName || '',
      lastName: customer?.lastName || '',
      email: customer?.email || '',
      phone: customer?.phone || '',
      address: customer?.address || '',
      city: customer?.city || '',
      state: customer?.state || '',
      tags: customer?.tags?.join(', ') || '',
      seasonalActive: customer?.seasonalActive ?? true,
    }
  });
  const seasonalActive = watch('seasonalActive');

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(',').map(s => s.trim()).filter(Boolean) : []
      };

      if (isEdit) {
        await customersApi.updateCustomer(customer!.id, payload);
      } else {
        // Look for duplicates
        const dupRes = await customersApi.checkDuplicate(payload);
        if (dupRes.success && dupRes.data.length > 0) {
          const proceed = window.confirm(`Found ${dupRes.data.length} potential duplicates. Proceed anyway?`);
          if (!proceed) return;
        }
        await customersApi.createCustomer(payload);
      }
      onComplete();
    } catch (e) {
      console.error(e);
      alert('Error saving customer');
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 animate-scale-in max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-brand"></div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">{isEdit ? 'Edit Customer' : 'New Customer'}</h2>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <input {...register('firstName')} className={`input-floating ${errors.firstName ? 'input-error' : ''}`} placeholder="First Name" />
            <label className="input-floating-label">First Name</label>
            {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
          </div>
          <div className="input-floating-wrapper">
            <input {...register('lastName')} className="input-floating" placeholder="Last Name" />
            <label className="input-floating-label">Last Name</label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="input-floating-wrapper">
            <input {...register('email')} className="input-floating" placeholder="Email" />
            <label className="input-floating-label">Email</label>
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
          </div>
          <div className="input-floating-wrapper">
            <input {...register('phone')} className="input-floating" placeholder="Phone" />
            <label className="input-floating-label">Phone</label>
          </div>
        </div>

        <div className="input-floating-wrapper">
          <input {...register('address')} className="input-floating" placeholder="Address" />
          <label className="input-floating-label">Address</label>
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

        <div className="input-floating-wrapper">
          <input {...register('tags')} className="input-floating" placeholder="Tags (comma separated)" />
          <label className="input-floating-label">Tags (comma separated)</label>
        </div>

        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
          <div>
            <p className="font-semibold text-slate-700 text-sm">Seasonal Service</p>
            <p className="text-xs text-slate-400">Include in seasonal job campaigns</p>
          </div>
          <button
            type="button"
            onClick={() => setValue('seasonalActive', !seasonalActive)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
              seasonalActive ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              seasonalActive ? 'translate-x-6' : 'translate-x-1'
            }`} />
          </button>
        </div>

        <div className="pt-6 flex justify-end gap-4 border-t border-slate-100">
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </form>
    </div>
  );
}
