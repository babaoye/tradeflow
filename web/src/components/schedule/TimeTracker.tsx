import { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { useToast } from '../../hooks/useToast';
import { scheduleApi } from '../../api/schedule';

interface TimeEntry {
  id: string;
  jobId: string;
  jobTitle: string;
  clockIn: string;
  clockOut?: string;
  totalMinutes?: number;
  breakMinutes: number;
}

interface TimeTrackerProps {
  onClockIn?: (jobId: string) => void;
  onClockOut?: (timeEntryId: string) => void;
}

export function TimeTracker({ onClockIn, onClockOut }: TimeTrackerProps) {
  const { showToast } = useToast();
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadTimeEntries();
  }, []);

  const loadTimeEntries = async () => {
    setIsLoading(true);
    try {
      const response = await scheduleApi.getTimesheet(
        new Date().toISOString(),
        new Date().toISOString()
      );
      setTimeEntries(response.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Failed to load time entries', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const handleClockIn = async () => {
    if (!selectedJobId) {
      showToast('Please select a job', 'error');
      return;
    }

    try {
      // Get current location
      if (!navigator.geolocation) {
        showToast('Geolocation is not supported by your browser', 'error');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await scheduleApi.clockIn(selectedJobId, latitude, longitude);
          showToast('Clocked in successfully', 'success');
          loadTimeEntries();
          setSelectedJobId('');
          onClockIn?.(selectedJobId);
        },
        () => {
          showToast('Unable to get your location', 'error');
        }
      );
    } catch (error: any) {
      showToast(error?.message || 'Failed to clock in', 'error');
    }
  };

  const handleClockOut = async (timeEntryId: string) => {
    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await scheduleApi.clockOut(timeEntryId, latitude, longitude, 0);
          showToast('Clocked out successfully', 'success');
          loadTimeEntries();
          onClockOut?.(timeEntryId);
        },
        () => {
          showToast('Unable to get your location', 'error');
        }
      );
    } catch (error: any) {
      showToast(error?.message || 'Failed to clock out', 'error');
    }
  };

  const openJobs = timeEntries.filter((e) => !e.clockOut);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">Time Tracker</h2>
        <div className="text-sm font-mono text-slate-500">
          {currentTime.toLocaleTimeString()}
        </div>
      </div>

      <div className="p-6">
        {/* Clock In Section */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Clock In</h3>
          <div className="flex gap-2">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
            >
              <option value="">Select a job...</option>
              {timeEntries.filter((e) => !e.clockOut).map((entry) => (
                <option key={entry.id} value={entry.jobId}>
                  {entry.jobTitle}
                </option>
              ))}
            </select>
            <Button onClick={handleClockIn} disabled={!selectedJobId || openJobs.length > 0}>
              {openJobs.length > 0 ? 'Already Clocked In' : 'Clock In'}
            </Button>
          </div>
          {openJobs.length > 0 && (
            <p className="text-xs text-amber-600 mt-2">
              You are already clocked in to: {openJobs[0].jobTitle}
            </p>
          )}
        </div>

        {/* Active Time Entries */}
        {openJobs.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Active Time Entry</h3>
            <div className="bg-indigo-50 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-indigo-900">{openJobs[0].jobTitle}</div>
                  <div className="text-sm text-indigo-700">
                    Started: {new Date(openJobs[0].clockIn).toLocaleTimeString()}
                  </div>
                </div>
                <Button variant="secondary" onClick={() => handleClockOut(openJobs[0].id)}>
                  Clock Out
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Today's History */}
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Today's History</h3>
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Loading...</div>
          ) : timeEntries.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No time entries today</div>
          ) : (
            <div className="space-y-2">
              {timeEntries.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div>
                    <div className="font-medium text-slate-800">{entry.jobTitle}</div>
                    <div className="text-xs text-slate-500">
                      {new Date(entry.clockIn).toLocaleDateString()} • {entry.breakMinutes} min break
                    </div>
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-700">
                    {entry.totalMinutes ? formatDuration(entry.totalMinutes) : '—'}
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