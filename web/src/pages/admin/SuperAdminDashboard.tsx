import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, Button, Badge } from '@/components/ui';
import { FiGlobe, FiBriefcase, FiUsers, FiActivity, FiArrowUpRight, FiShield } from 'react-icons/fi';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    totalBusinesses: 0,
    totalUsers: 0,
    activeSessions: 0,
    monthlyRevenue: 0,
    growthRate: 0,
  });
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchBusinesses();
  }, []);

  async function fetchStats() {
    try {
      // Platform level stats (mocked for now, needs backend endpoint)
      setStats({
        totalBusinesses: 124,
        totalUsers: 842,
        activeSessions: 52,
        monthlyRevenue: 12450.00,
        growthRate: 12.5,
      });
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchBusinesses() {
    try {
      const res = await axios.get('/api/v1/admin/businesses');
      setBusinesses(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Platform Control Center</h1>
          <p className="text-slate-500 mt-2">Executive overview of the TradeFlow ecosystem.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <FiGlobe /> View Live Status
          </Button>
          <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700">
            <FiShield /> Security Audit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Businesses" 
          value={stats.totalBusinesses} 
          icon={<FiBriefcase className="text-blue-600" />} 
          trend="+12% this month"
          color="bg-blue-50"
        />
        <StatCard 
          title="Total Users" 
          value={stats.totalUsers} 
          icon={<FiUsers className="text-indigo-600" />} 
          trend="+8% this month"
          color="bg-indigo-50"
        />
        <StatCard 
          title="Monthly Revenue" 
          value={`$${stats.monthlyRevenue.toLocaleString()}`} 
          icon={<FiArrowUpRight className="text-emerald-600" />} 
          trend="+15% vs last month"
          color="bg-emerald-50"
        />
        <StatCard 
          title="Active Sessions" 
          value={stats.activeSessions} 
          icon={<FiActivity className="text-orange-600" />} 
          trend="Real-time"
          color="bg-orange-50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-0 overflow-hidden shadow-sm border-slate-200">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
            <h2 className="text-lg font-bold text-slate-900">Business Tenants</h2>
            <Button variant="ghost" size="sm" className="text-indigo-600">View All</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Business Name</th>
                  <th className="px-6 py-4">Trade</th>
                  <th className="px-6 py-4">Users</th>
                  <th className="px-6 py-4">Plan</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {businesses.length > 0 ? businesses.map((biz) => (
                  <tr key={biz.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900">{biz.name}</td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="capitalize">{biz.tradeType}</Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{biz._count?.users || 0} users</td>
                    <td className="px-6 py-4">
                       <SubscriptionBadge plan={biz.subscriptionPlan} />
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      {new Date(biz.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm" className="text-slate-400 hover:text-indigo-600">Impersonate</Button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                      {loading ? 'Scanning platform ecosystem...' : 'No businesses found on platform.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-6 border-slate-200 shadow-sm flex flex-col">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Security Events</h2>
          <div className="space-y-6 flex-1">
             <SecurityEvent icon={<FiShield />} text="Global IP rate limit triggered" time="2m ago" level="warning" />
             <SecurityEvent icon={<FiUsers />} text="New business registration: Apex Plumbing" time="45m ago" level="info" />
             <SecurityEvent icon={<FiActivity />} text="System backup completed successfully" time="2h ago" level="success" />
             <SecurityEvent icon={<FiShield />} text="Failed login attempt detected from 192.168.1.1" time="4h ago" level="danger" />
          </div>
          <Button variant="outline" className="mt-8 w-full border-slate-200 text-slate-600">View Platform Logs</Button>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend, color }: any) {
  return (
    <Card className={`p-6 border-none shadow-sm ${color}`}>
      <div className="flex justify-between items-start">
        <div className="p-2 bg-white rounded-xl shadow-sm">{icon}</div>
        <p className="text-xs font-bold text-slate-500">{trend}</p>
      </div>
      <div className="mt-4">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-3xl font-extrabold text-slate-900 mt-1">{value}</p>
      </div>
    </Card>
  );
}

function SubscriptionBadge({ plan }: { plan: string }) {
  const styles: any = {
    solo: "bg-slate-100 text-slate-600 border-slate-200",
    small_team: "bg-blue-50 text-blue-600 border-blue-100",
    growing_team: "bg-indigo-50 text-indigo-600 border-indigo-100",
  };
  return (
    <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${styles[plan] || styles.solo}`}>
      {plan.replace('_', ' ')}
    </div>
  );
}

function SecurityEvent({ icon, text, time, level }: any) {
  const colors: any = {
    warning: "text-amber-600 bg-amber-50",
    info: "text-blue-600 bg-blue-50",
    success: "text-emerald-600 bg-emerald-50",
    danger: "text-red-600 bg-red-50",
  };
  return (
    <div className="flex gap-4 items-start group cursor-default">
      <div className={`p-2 rounded-lg transition-transform group-hover:scale-110 ${colors[level]}`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 truncate">{text}</p>
        <p className="text-xs text-slate-400 mt-1">{time}</p>
      </div>
    </div>
  );
}
