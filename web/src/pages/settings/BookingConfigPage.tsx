import React, { useState, useEffect } from 'react';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { Clock, Globe, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

export default function BookingConfigPage() {
  const { business } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    enabled: true,
    allowGuestBooking: true,
    requirePhone: true,
    leadTimeHours: 24,
    availabilityWindowDays: 30,
    services: [
      { id: '1', name: 'Standard Service Call', price: 99, duration: 60 },
      { id: '2', name: 'Emergency Repair', price: 199, duration: 90 },
      { id: '3', name: 'Maintenance Inspection', price: 79, duration: 45 },
    ]
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put('/api/v1/business/booking-config', config);
    } catch {
      alert('Failed to save booking configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Booking Widget</h1>
          <p className="text-slate-500 text-sm mt-1">Configure your public booking page and availability</p>
        </div>
        <Button onClick={handleSave} loading={loading}>Save Changes</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-600" />
              General Visibility
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div>
                  <p className="font-medium text-slate-800">Enable Public Booking</p>
                  <p className="text-xs text-slate-500">Allow customers to book directly from your website</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={config.enabled} 
                  onChange={(e) => setConfig({...config, enabled: e.target.checked})}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div>
                  <p className="font-medium text-slate-800">Require Phone Number</p>
                  <p className="text-xs text-slate-500">Mandatory for SMS confirmation and technician contact</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={config.requirePhone} 
                  onChange={(e) => setConfig({...config, requirePhone: e.target.checked})}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              Scheduling Rules
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Minimum Lead Time (Hours)</label>
                <input 
                  type="number" 
                  value={config.leadTimeHours}
                  onChange={(e) => setConfig({...config, leadTimeHours: parseInt(e.target.value)})}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Horizon Window (Days)</label>
                <input 
                  type="number" 
                  value={config.availabilityWindowDays}
                  onChange={(e) => setConfig({...config, availabilityWindowDays: parseInt(e.target.value)})}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
             <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                  Offered Services
                </h2>
                <Button variant="ghost" size="sm" className="text-indigo-600">+ Add Service</Button>
             </div>
             <div className="divide-y divide-slate-100">
                {config.services.map((service) => (
                   <div key={service.id} className="py-4 flex items-center justify-between">
                      <div>
                         <p className="font-medium text-slate-800">{service.name}</p>
                         <p className="text-xs text-slate-500">{service.duration} mins • ${service.price}</p>
                      </div>
                      <Button variant="ghost" size="sm" className="text-red-500">Remove</Button>
                   </div>
                ))}
             </div>
          </div>
        </div>

        <div className="space-y-6">
           <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-200">
              <h3 className="font-bold mb-2">Live Preview</h3>
              <p className="text-sm text-indigo-100 mb-4">This is what your customers will see on your booking widget.</p>
              <div className="bg-white/10 rounded-xl p-4 border border-white/20">
                 <p className="text-xs font-bold uppercase tracking-wider opacity-60">Your Widget URL</p>
                 <p className="text-sm font-mono mt-1 break-all">tradeflow.pro/book/{business?.id?.slice(0,8)}</p>
              </div>
              <Button variant="secondary" className="w-full mt-4 bg-white text-indigo-600 hover:bg-slate-50 border-none">
                 Open Widget
              </Button>
           </div>

           <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <h3 className="font-semibold text-slate-800 mb-2">Pro Tip</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                 Higher lead times (e.g. 24 hours) prevent last-minute scheduling surprises, while a shorter horizon (e.g. 14 days) creates a sense of urgency.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}
