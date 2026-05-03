import { useState, useEffect, ChangeEvent } from 'react';
import axios from 'axios';
import { Card, Badge, Input, Button } from '@/components/ui';
import { FiSearch, FiClock, FiFilter } from 'react-icons/fi';

export default function AuditLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    entityType: '',
  });

  useEffect(() => {
    fetchLogs();
  }, [filters]);

  async function fetchLogs() {
    try {
      setLoading(true);
      const res = await axios.get('/api/v1/jobs/audit-log', { params: filters });
      // Note: Backend might need a more generic audit log endpoint if not just job-related
      setLogs(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit History</h1>
          <p className="text-slate-500 text-sm mt-1">Full operational trace of all changes within your business.</p>
        </div>
        <div className="flex gap-3">
           <Button variant="secondary" className="gap-2"><FiFilter /> Advanced Filter</Button>
           <Button variant="secondary" className="gap-2">Export Logs</Button>
        </div>
      </div>

      <Card className="p-4 bg-slate-50/50 border-slate-200">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input 
              label=""
              placeholder="Search actions, users, or entities..." 
              className="pl-10 bg-white"
              value={filters.search}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFilters(f => ({ ...f, search: e.target.value }))}
            />
          </div>
          <select 
            className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
            value={filters.entityType}
            onChange={(e) => setFilters(f => ({ ...f, entityType: e.target.value }))}
          >
            <option value="">All Entities</option>
            <option value="job">Jobs</option>
            <option value="customer">Customers</option>
            <option value="quote">Quotes</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden border-slate-200 shadow-sm transition-all">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Entity</th>
                <th className="px-6 py-4">Changes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length > 0 ? logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-slate-900 font-medium">
                       <FiClock className="text-slate-400" />
                       {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
                        {log.user?.firstName?.charAt(0) || 'U'}
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{log.user?.firstName} {log.user?.lastName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={getActionVariant(log.action)} className="font-bold px-3 py-1">
                      {log.action.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    <span className="font-bold text-slate-700 uppercase text-[10px] bg-slate-100 px-2 py-1 rounded mr-2">{log.entityType}</span>
                    {log.entityId.slice(0, 8)}...
                  </td>
                  <td className="px-6 py-4">
                     <pre className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded shadow-inner max-w-xs overflow-hidden truncate">
                       {JSON.stringify(log.changes)}
                     </pre>
                  </td>
                </tr>
              )) : (
                <tr>
                   <td colSpan={5} className="px-6 py-20 text-center text-slate-400">
                     {loading ? 'Retrieving enterprise logs...' : 'No audit records found matching filters.'}
                   </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function getActionVariant(action: string): any {
  if (action.includes('create')) return 'success';
  if (action.includes('delete') || action.includes('cancelled')) return 'danger';
  if (action.includes('update')) return 'warning';
  return 'secondary';
}
