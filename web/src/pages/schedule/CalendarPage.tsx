import { useState, useEffect } from 'react';
import { Calendar } from '../../components/schedule/Calendar';
import { scheduleApi } from '../../api/schedule';
import { useToast } from '../../hooks/useToast';
import axios from 'axios';

export default function CalendarPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
  });

  useEffect(() => {
    loadSchedule();
  }, [dateRange]);

  const loadSchedule = async () => {
    setIsLoading(true);
    try {
      const response = await scheduleApi.getSchedule(
        dateRange.startDate,
        dateRange.endDate
      );
      setEvents(response.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Failed to load schedule', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEventDrop = async (eventId: string, newStart: Date, newEnd: Date) => {
    try {
      await axios.patch(`/api/v1/jobs/${eventId}`, {
        scheduledStart: newStart.toISOString(),
        scheduledEnd: newEnd.toISOString(),
      });
      loadSchedule();
    } catch {
      showToast('Failed to reschedule job', 'error');
    }
  };

  const formatEvent = (job: any) => ({
    id: job.id,
    title: job.title,
    start: new Date(job.scheduledStart || job.createdAt),
    end: new Date(job.scheduledEnd || new Date(new Date(job.scheduledStart || job.createdAt).getTime() + 2 * 60 * 60 * 1000)),
    customerName: job.customer?.firstName && job.customer?.lastName
      ? `${job.customer.firstName} ${job.customer.lastName}`
      : job.customer?.email || 'No customer',
    status: job.status,
    technicianId: job.assignedTo || undefined,
    technicianName: job.assignedToUser
      ? `${job.assignedToUser.firstName} ${job.assignedToUser.lastName}`
      : 'Unassigned',
  });

  const formattedEvents = events.map(formatEvent);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Schedule</h1>
        <p className="text-slate-500 text-sm mt-1">View and manage your jobs on the calendar</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Loading schedule...</p>
          </div>
        </div>
      ) : (
        <Calendar events={formattedEvents} onEventDrop={handleEventDrop} />
      )}
    </div>
  );
}