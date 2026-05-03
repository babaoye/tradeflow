import { useState, useEffect } from 'react';
import { TimeTracker } from '../../components/schedule/TimeTracker';
import { scheduleApi } from '../../api/schedule';
import { useToast } from '../../hooks/useToast';
import { useAuthStore } from '../../store/authStore';

export default function TimeTrackingPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    setIsLoading(true);
    try {
      const response = await scheduleApi.getSchedule(
        new Date().toISOString().split('T')[0],
        new Date().toISOString().split('T')[0]
      );
      setJobs(response.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Failed to load jobs', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Time Tracking</h1>
        <p className="text-slate-500 text-sm mt-1">Clock in/out and track your work hours</p>
      </div>

      <TimeTracker />

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">Available Jobs</h2>
        </div>
        <div className="p-6">
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Loading jobs...</div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No jobs available today</div>
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
                  <div>
                    <div className="font-semibold text-slate-800">{job.title}</div>
                    <div className="text-sm text-slate-500">
                      {job.customer?.firstName && job.customer?.lastName
                        ? `${job.customer.firstName} ${job.customer.lastName}`
                        : job.customer?.email || 'No customer'}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {job.scheduledStart
                        ? new Date(job.scheduledStart).toLocaleDateString()
                        : 'Unscheduled'}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-indigo-600">
                    {job.status === 'in_progress' ? 'In Progress' : job.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}