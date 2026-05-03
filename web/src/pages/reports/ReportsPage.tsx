import { useState, useEffect } from 'react';
import { reportsApi, ReportType, ExportFormat } from '../../api/reports';
import axios from 'axios';

const REPORT_OPTIONS: { value: ReportType; label: string }[] = [
  { value: 'dashboard', label: 'Dashboard Summary' },
  { value: 'revenue-by-service', label: 'Revenue by Service' },
  { value: 'revenue-by-technician', label: 'Revenue by Technician' },
  { value: 'job-completion-rate', label: 'Job Completion Rate' },
  { value: 'estimate-conversion-rate', label: 'Estimate Conversion Rate' },
];

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-3xl font-black text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('dashboard');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [scheduleEmail, setScheduleEmail] = useState('');
  const [scheduleFreq, setScheduleFreq] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [scheduleMsg, setScheduleMsg] = useState('');

  useEffect(() => {
    fetchReport();
  }, [activeReport]);

  const fetchReport = async () => {
    setLoading(true);
    setData(null);
    try {
      const params = { startDate: startDate || undefined, endDate: endDate || undefined };
      let res: any;
      switch (activeReport) {
        case 'dashboard': res = await reportsApi.getDashboard(); break;
        case 'revenue-by-service': res = await reportsApi.getRevenueByService(params); break;
        case 'revenue-by-technician': res = await reportsApi.getRevenueByTechnician(params); break;
        case 'job-completion-rate': res = await reportsApi.getJobCompletionRate(params); break;
        case 'estimate-conversion-rate': res = await reportsApi.getEstimateConversionRate(params); break;
      }
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    const params = { startDate: startDate || undefined, endDate: endDate || undefined };
    const searchParams = new URLSearchParams({ report: activeReport, format });
    if (params.startDate) searchParams.set('startDate', params.startDate);
    if (params.endDate) searchParams.set('endDate', params.endDate);
    const url = `/api/v1/reports/export?${searchParams.toString()}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${activeReport}-${new Date().toISOString().slice(0, 10)}.${format}`;
    a.click();
  };

  const handleSchedule = async () => {
    if (!scheduleEmail) return;
    try {
      await axios.post('/api/v1/reports/schedule', { frequency: scheduleFreq, email: scheduleEmail });
      setScheduleMsg(`✓ Scheduled ${scheduleFreq} report to ${scheduleEmail}`);
      setScheduleEmail('');
    } catch {
      setScheduleMsg('Failed to schedule report');
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
          <p className="text-slate-500 text-sm mt-1">Analyse your business performance</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('csv')} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
            Export CSV
          </button>
          <button onClick={() => handleExport('pdf')} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition">
            Export PDF
          </button>
        </div>
      </div>

      {/* Report selector + date range */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Report Type</label>
          <select
            value={activeReport}
            onChange={(e) => setActiveReport(e.target.value as ReportType)}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none"
          >
            {REPORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none" />
        </div>
        <button onClick={fetchReport} className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 transition">
          Run Report
        </button>
      </div>

      {/* Report output */}
      {loading && (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          {activeReport === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Jobs Today" value={String(data.jobs_today)} />
                <StatCard label="Jobs This Month" value={String(data.jobs_this_month)} />
                <StatCard label="Revenue This Month" value={`$${Number(data.revenue_this_month).toLocaleString()}`} />
                <StatCard label="Outstanding" value={`$${Number(data.outstanding_invoices).toLocaleString()}`} sub={`${data.outstanding_count} invoices`} />
              </div>
              {data.technician_utilization?.length > 0 && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-4">Technician Utilization</h3>
                  <div className="space-y-3">
                    {data.technician_utilization.map((t: any) => (
                      <div key={t.userId} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
                        <span className="font-medium text-slate-700">{t.name}</span>
                        <span className="text-sm font-mono text-indigo-600">{Math.floor(t.total_minutes / 60)}h {t.total_minutes % 60}m</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeReport === 'revenue-by-service' && Array.isArray(data) && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <table className="w-full text-left">
                <thead><tr className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Service</th>
                  <th className="px-6 py-3 text-right">Revenue</th>
                  <th className="px-6 py-3 text-right">Invoices</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {data.map((row: any) => (
                    <tr key={row.service} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-800">{row.service}</td>
                      <td className="px-6 py-4 text-right font-semibold text-emerald-600">${Number(row.revenue).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{row.invoice_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'revenue-by-technician' && Array.isArray(data) && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <table className="w-full text-left">
                <thead><tr className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Technician</th>
                  <th className="px-6 py-3 text-right">Revenue</th>
                  <th className="px-6 py-3 text-right">Jobs</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {data.map((row: any) => (
                    <tr key={row.userId} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-800">{row.name}</td>
                      <td className="px-6 py-4 text-right font-semibold text-emerald-600">${Number(row.revenue).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{row.job_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'job-completion-rate' && data && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <StatCard label="Total Jobs" value={String(data.total_jobs)} />
              <StatCard label="Completed" value={String(data.completed_jobs)} />
              <StatCard label="Cancelled" value={String(data.cancelled_jobs)} />
              <StatCard label="Completion Rate" value={`${data.completion_rate}%`} />
              <StatCard label="Cancellation Rate" value={`${data.cancellation_rate}%`} />
            </div>
          )}

          {activeReport === 'estimate-conversion-rate' && data && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <StatCard label="Total Quotes" value={String(data.total_quotes)} />
              <StatCard label="Accepted" value={String(data.accepted_quotes)} />
              <StatCard label="Declined" value={String(data.declined_quotes)} />
              <StatCard label="Expired" value={String(data.expired_quotes)} />
              <StatCard label="Conversion Rate" value={`${data.conversion_rate}%`} />
            </div>
          )}
        </div>
      )}

      {/* Schedule delivery */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-800 mb-4">Schedule Report Delivery</h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Email</label>
            <input
              type="email"
              value={scheduleEmail}
              onChange={(e) => setScheduleEmail(e.target.value)}
              placeholder="admin@company.com"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Frequency</label>
            <select
              value={scheduleFreq}
              onChange={(e) => setScheduleFreq(e.target.value as any)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <button onClick={handleSchedule} className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition">
            Schedule
          </button>
        </div>
        {scheduleMsg && <p className="text-sm mt-3 text-indigo-600 font-medium">{scheduleMsg}</p>}
      </div>
    </div>
  );
}
