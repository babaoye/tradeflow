import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Bell, Mail, MessageSquare, Smartphone, Zap } from 'lucide-react';
import axios from 'axios';

export default function NotificationSettingsPage() {
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    email: {
      newJobAssigned: true,
      quoteAccepted: true,
      paymentReceived: true,
      lowStockAlert: false,
    },
    sms: {
      jobReminder: true,
      technicianArrival: true,
      paymentRequest: true,
    },
    push: {
      newChat: true,
      statusUpdates: true,
      mention: true,
    }
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put('/api/v1/notifications/settings', settings);
    } catch {
      alert('Failed to save notification settings');
    } finally {
      setLoading(false);
    }
  };

  const ToggleRow = ({ label, desc, checked, onChange }: any) => (
    <div className="flex items-center justify-between py-4">
      <div className="flex-1 pr-4">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500 mt-1">{desc}</p>
      </div>
      <input 
        type="checkbox" 
        checked={checked} 
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
      />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="text-slate-500 text-sm mt-1">Control how and when you want to be notified</p>
        </div>
        <Button onClick={handleSave} loading={loading}>Save All</Button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Email Settings */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
           <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
              <Mail className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-800">Email Notifications</h2>
           </div>
           <div className="px-6 divide-y divide-slate-100">
              <ToggleRow 
                label="New Job Assignments" 
                desc="Receive an email whenever a new job is assigned to your team"
                checked={settings.email.newJobAssigned}
                onChange={(v: boolean) => setSettings({...settings, email: {...settings.email, newJobAssigned: v}})}
              />
              <ToggleRow 
                label="Quote Acceptance" 
                desc="Get notified immediately when a customer accepts your proposal"
                checked={settings.email.quoteAccepted}
                onChange={(v: boolean) => setSettings({...settings, email: {...settings.email, quoteAccepted: v}})}
              />
              <ToggleRow 
                label="Financial Settlements" 
                desc="Confirmation of digital payments settled via Stripe"
                checked={settings.email.paymentReceived}
                onChange={(v: boolean) => setSettings({...settings, email: {...settings.email, paymentReceived: v}})}
              />
           </div>
        </div>

        {/* SMS Settings */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
           <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-800">Critical SMS Alerts</h2>
           </div>
           <div className="px-6 divide-y divide-slate-100">
              <ToggleRow 
                label="Client Reminders" 
                desc="Automatic SMS to customers 24 hours before their scheduled service"
                checked={settings.sms.jobReminder}
                onChange={(v: boolean) => setSettings({...settings, sms: {...settings.sms, jobReminder: v}})}
              />
              <ToggleRow 
                label="Technician En-Route" 
                desc="Notify customers via text when a technician starts travel"
                checked={settings.sms.technicianArrival}
                onChange={(v: boolean) => setSettings({...settings, sms: {...settings.sms, technicianArrival: v}})}
              />
           </div>
        </div>

        {/* Push Settings */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
           <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-800">Mobile Push Notifications</h2>
           </div>
           <div className="px-6 divide-y divide-slate-100">
              <ToggleRow 
                label="Direct Messages" 
                desc="Professional chat alerts from customers via the portal"
                checked={settings.push.newChat}
                onChange={(v: boolean) => setSettings({...settings, push: {...settings.push, newChat: v}})}
              />
              <ToggleRow 
                label="Job Status Updates" 
                desc="Real-time updates on job progress and completions"
                checked={settings.push.statusUpdates}
                onChange={(v: boolean) => setSettings({...settings, push: {...settings.push, statusUpdates: v}})}
              />
           </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 flex gap-4">
           <Zap className="w-6 h-6 text-indigo-600 flex-shrink-0" />
           <div>
              <p className="text-sm font-bold text-indigo-900">Communication Credits</p>
              <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                 You are currently on the "Solo" plan. SMS notifications are charged per message after your monthly limit. Upgrade for higher volume.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}
