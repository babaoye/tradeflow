import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { reportsApi, DashboardSummary } from '../../api/reports';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function minutesToHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-pulse">
      <div className="h-4 bg-slate-200 rounded w-1/2 mb-3" />
      <div className="h-8 bg-slate-200 rounded w-2/3" />
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  accent: string;
}

function StatCard({ label, value, icon, accent }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${accent}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

interface QuickActionProps {
  to: string;
  icon: string;
  label: string;
}

function QuickAction({ to, icon, label }: QuickActionProps) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all duration-200 group"
    >
      <span className="text-2xl group-hover:scale-110 transition-transform duration-200">{icon}</span>
      <span className="text-sm font-medium text-slate-600 group-hover:text-indigo-600 transition-colors duration-200">
        {label}
      </span>
    </Link>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportsApi.getDashboard();
      setSummary(response.data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load dashboard data';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const chartData = (summary?.technician_utilization ?? []).map((t) => ({
    name: t.name ? t.name.split(' ')[0] : 'Tech',
    hours: parseFloat((t.total_minutes / 60).toFixed(1)),
    fullName: t.name || 'Unknown Technician',
    minutes: t.total_minutes,
  }));

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3">
          <span className="text-red-500 text-xl">⚠️</span>
          <div>
            <p className="text-red-700 font-medium">Failed to load dashboard</p>
            <p className="text-red-500 text-sm">{error}</p>
          </div>
          <button
            onClick={loadDashboard}
            className="ml-auto text-sm font-medium text-red-600 hover:text-red-800 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {isLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard label="Jobs Today" value={summary?.jobs_today ?? 0} icon="🔧" accent="bg-blue-50" />
            <StatCard label="Jobs This Month" value={summary?.jobs_this_month ?? 0} icon="📋" accent="bg-indigo-50" />
            <StatCard
              label="Revenue This Month"
              value={formatCurrency(summary?.revenue_this_month ?? 0)}
              icon="💰"
              accent="bg-green-50"
            />
            <StatCard
              label="Outstanding Invoices"
              value={`${formatCurrency(summary?.outstanding_invoices ?? 0)} (${summary?.outstanding_count ?? 0})`}
              icon="📄"
              accent="bg-amber-50"
            />
          </>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <QuickAction to="/jobs" icon="🔧" label="Jobs" />
          <QuickAction to="/customers" icon="👥" label="Customers" />
          <QuickAction to="/quotes" icon="📝" label="Quotes" />
          <QuickAction to="/invoices" icon="💳" label="Invoices" />
        </div>
      </div>

      {/* Technician Utilization */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Technician Utilization</h2>
          <p className="text-sm text-slate-500 mb-6">Hours worked this month</p>
          {isLoading ? (
            <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />
          ) : chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              No utilization data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip
                  formatter={(value: number, _name: string, props) => [
                    `${value}h (${minutesToHours(props?.payload?.minutes ?? 0)})`,
                    props?.payload?.fullName ?? '',
                  ]}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="hours" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Utilization List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Technician Details</h2>
          <p className="text-sm text-slate-500 mb-6">Individual hours this month</p>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (summary?.technician_utilization ?? []).length === 0 ? (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
              No technician data available
            </div>
          ) : (
            <div className="space-y-3">
              {(summary?.technician_utilization ?? []).map((tech) => {
                const hours = tech.total_minutes / 60;
                const maxMinutes = Math.max(
                  ...summary!.technician_utilization.map((t) => t.total_minutes),
                  1
                );
                const pct = Math.round((tech.total_minutes / maxMinutes) * 100);
                return (
                  <div key={tech.userId} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm flex-shrink-0">
                      {tech.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-slate-700 truncate">{tech.name}</span>
                        <span className="text-sm text-slate-500 ml-2 flex-shrink-0">{hours.toFixed(1)}h</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-1">Recent Activity</h2>
        <p className="text-sm text-slate-500 mb-6">Real-time pulse of your operations</p>
        
        <div className="space-y-4">
          {summary?.recent_activity?.length ? (
            summary.recent_activity.map((activity, idx) => (
              <div key={idx} className="flex gap-4 p-3 hover:bg-slate-50 rounded-xl transition-all">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg">
                  {activity.type === 'job' ? '🔧' : activity.type === 'payment' ? '💰' : '📋'}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{activity.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{activity.description}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{new Date(activity.timestamp).toLocaleString()}</p>
                </div>
              </div>
            )
          )) : (
            <div className="text-center py-12 text-slate-400 text-sm italic">
              No recent activity found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
