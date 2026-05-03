import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, Button, Badge } from '@/components/ui';

export default function CustomerPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await axios.get(`/api/v1/portal/${token}`);
        setData(res.data.data);
      } catch (err) {
        console.error('Failed to load portal', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [token]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading your secure portal...</div>;
  if (!data) return <div className="p-8 text-center text-red-500">Invalid or expired portal link.</div>;

  const { customer, business, jobs, quotes, invoices } = data;
  const [message, setMessage] = useState('');
  const [messageSent, setMessageSent] = useState(false);

  const handleAcceptQuote = async (quoteId: string) => {
    try {
      await axios.post('/api/v1/portal/accept-quote', { token, quoteId });
      setData((d: any) => ({
        ...d,
        quotes: d.quotes.map((q: any) => q.id === quoteId ? { ...q, status: 'accepted' } : q),
      }));
    } catch { alert('Failed to accept quote'); }
  };

  const handleDeclineQuote = async (quoteId: string) => {
    const reason = prompt('Reason for declining (optional):') ?? undefined;
    try {
      await axios.post('/api/v1/portal/decline-quote', { token, quoteId, reason });
      setData((d: any) => ({
        ...d,
        quotes: d.quotes.map((q: any) => q.id === quoteId ? { ...q, status: 'declined' } : q),
      }));
    } catch { alert('Failed to decline quote'); }
  };

  const handlePayNow = async (invoiceId: string) => {
    try {
      const res = await axios.post('/api/v1/portal/checkout', { token, invoiceId });
      const { clientSecret } = res.data.data;
      // Open Stripe payment — redirect to hosted page using clientSecret
      window.location.href = `https://checkout.stripe.com/pay/${clientSecret}`;
    } catch { alert('Failed to initiate payment'); }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    try {
      await axios.post('/api/v1/portal/message', { token, content: message });
      setMessage('');
      setMessageSent(true);
      setTimeout(() => setMessageSent(false), 3000);
    } catch { alert('Failed to send message'); }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{business.name} — Customer Portal</h1>
          <p className="text-gray-600">Welcome, {customer.firstName}!</p>
        </div>
        {business.logoUrl && <img src={business.logoUrl} alt="Logo" className="h-12 w-auto" />}
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <Card title="Active Jobs">
          <div className="space-y-4">
            {jobs.map((job: any) => (
              <div key={job.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <div className="font-medium">{job.title}</div>
                  <div className="text-sm text-gray-500">{new Date(job.createdAt).toLocaleDateString()}</div>
                </div>
                <Badge variant="secondary">{job.status}</Badge>
              </div>
            ))}
            {jobs.length === 0 && <p className="text-gray-500 italic">No active jobs found.</p>}
          </div>
        </Card>

        <Card title="Open Quotes">
          <div className="space-y-4">
            {quotes.map((quote: any) => (
              <div key={quote.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <div className="font-medium">#{quote.quoteNumber} — {quote.title}</div>
                  <div className="text-sm font-bold">${quote.total}</div>
                </div>
                {quote.status === 'sent' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleAcceptQuote(quote.id)}>Accept</Button>
                    <Button size="sm" variant="secondary" onClick={() => handleDeclineQuote(quote.id)}>Decline</Button>
                  </div>
                )}
                {quote.status === 'accepted' && <Badge variant="success">Accepted</Badge>}
                {quote.status === 'declined' && <Badge variant="secondary">Declined</Badge>}
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="mb-12">
        <Card title="Invoices & Payments">
          <table className="w-full text-left">
            <thead>
              <tr className="text-sm text-gray-500 border-b">
                <th className="py-2">Invoice #</th>
                <th>Due Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv: any) => (
                <tr key={inv.id} className="border-b">
                  <td className="py-3">#{inv.invoiceNumber}</td>
                  <td>{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : 'N/A'}</td>
                  <td className="font-medium">${inv.total}</td>
                  <td><Badge>{inv.status}</Badge></td>
                  <td>
                    {(inv.status === 'sent' || inv.status === 'partial') && (
                      <Button size="sm" variant="primary" onClick={() => handlePayNow(inv.id)}>Pay Now</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section className="mb-12">
        <Card title="Send a Message">
          <div className="space-y-3">
            <textarea
              className="w-full border rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
              rows={4}
              placeholder="Type your message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {messageSent && <p className="text-green-600 text-sm">Message sent successfully!</p>}
            <Button onClick={handleSendMessage} disabled={!message.trim()}>Send Message</Button>
          </div>
        </Card>
      </section>

      <footer className="text-center text-gray-500 text-sm py-8 border-t">
        <p>Contact us: {business.phone} | {business.email}</p>
        <p className="mt-2">Powered by TradeFlow</p>
      </footer>
    </div>
  );
}
