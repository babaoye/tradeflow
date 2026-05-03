import { useState, useEffect } from 'react';
import { DispatchBoard } from '../../components/schedule/DispatchBoard';
import { scheduleApi } from '../../api/schedule';
import { useToast } from '../../hooks/useToast';
import { useGpsSocket } from '../../hooks/useGpsSocket';

export default function DispatchPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Real-time GPS locations via Socket.io
  const { technicians: liveTechnicians } = useGpsSocket();

  useEffect(() => {
    loadDispatchData();
  }, []);

  const loadDispatchData = async () => {
    setIsLoading(true);
    try {
      const scheduleResponse = await scheduleApi.getSchedule(
        new Date().toISOString().split('T')[0],
        new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0]
      );
      setEvents(scheduleResponse.data || []);
    } catch (error: any) {
      showToast(error?.message || 'Failed to load dispatch data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const formatEvent = (job: any) => ({
    id: job.id,
    title: job.title,
    start: job.scheduledStart || job.createdAt,
    end:
      job.scheduledEnd ||
      new Date(
        new Date(job.scheduledStart || job.createdAt).getTime() + 2 * 60 * 60 * 1000
      ),
    customerName:
      job.customer?.firstName && job.customer?.lastName
        ? `${job.customer.firstName} ${job.customer.lastName}`
        : job.customer?.email || 'No customer',
    status: job.status,
    technicianName: job.assignedToUser
      ? `${job.assignedToUser.firstName} ${job.assignedToUser.lastName}`
      : 'Unassigned',
    address: job.address,
  });

  // Merge live socket locations into the technician list
  const formattedTechnicians = Object.values(liveTechnicians).map((tech) => ({
    id: tech.userId,
    name: [tech.user.firstName, tech.user.lastName].filter(Boolean).join(' ') || tech.userId,
    avatarUrl: tech.user.avatarUrl ?? undefined,
    latitude: tech.latitude,
    longitude: tech.longitude,
  }));

  const formattedEvents = events.map(formatEvent);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dispatch Board</h1>
        <p className="text-slate-500 text-sm mt-1">
          Monitor technician locations and job schedule
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Loading dispatch data...</p>
          </div>
        </div>
      ) : (
        <DispatchBoard events={formattedEvents} technicians={formattedTechnicians} />
      )}
    </div>
  );
}
