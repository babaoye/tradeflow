import React, { useState } from 'react';
import axios from 'axios';
import { Card, Input, Button, Badge } from '@/components/ui';

export default function PublicBookingPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    serviceType: 'Plumbing',
    description: '',
    preferredDate: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/v1/booking', { ...form, businessId: 'placeholder-uuid' });
      setSubmitted(true);
    } catch (err) {
      alert('Failed to submit booking request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-md mx-auto mt-20 text-center p-8 bg-white rounded-xl shadow-lg">
        <div className="text-4xl mb-4">✅</div>
        <h2 className="text-2xl font-bold mb-2">Request Sent!</h2>
        <p className="text-gray-600 mb-6">We've received your booking request for {form.serviceType}. Our team will contact you shortly.</p>
        <Button onClick={() => setSubmitted(false)}>Send Another Request</Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-10">
      <header className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Book a Service</h1>
        <p className="text-gray-600">Quick and easy online booking for all your trade needs.</p>
      </header>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="First Name" 
              required 
              value={form.firstName} 
              onChange={(e) => setForm({...form, firstName: e.target.value})}
            />
            <Input 
              label="Last Name" 
              required 
              value={form.lastName} 
              onChange={(e) => setForm({...form, lastName: e.target.value})}
            />
          </div>
          
          <Input 
            label="Email Address" 
            type="email" 
            required 
            value={form.email}
            onChange={(e) => setForm({...form, email: e.target.value})}
          />
          
          <Input 
            label="Phone Number" 
            type="tel" 
            required 
            value={form.phone}
            onChange={(e) => setForm({...form, phone: e.target.value})}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service Required</label>
            <select 
              className="w-full border rounded-md p-2"
              value={form.serviceType}
              onChange={(e) => setForm({...form, serviceType: e.target.value})}
            >
              <option>Plumbing</option>
              <option>Electrical</option>
              <option>HVAC</option>
              <option>General Maintenance</option>
            </select>
          </div>

          <Input 
            label="Description of Issue" 
            value={form.description}
            onChange={(e) => setForm({...form, description: e.target.value})}
            placeholder="Tell us what needs fixing..."
          />

          <Input 
            label="Preferred Date" 
            type="date"
            value={form.preferredDate}
            onChange={(e) => setForm({...form, preferredDate: e.target.value})}
          />

          <Button type="submit" className="w-full h-12 text-lg" disabled={loading}>
            {loading ? 'Submitting...' : 'Request Booking'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
