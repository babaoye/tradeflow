import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, Platform } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { MapView } from '../../src/components/ui/MapView';
import { scheduleApi } from '../../src/api/schedule';
import { useGpsTracking, GeofenceArrivalPayload } from '../../src/hooks/useGpsTracking';
import axios from 'axios';

const TECH_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function getTechColor(technicianId?: string): string {
  if (!technicianId) return TECH_COLORS[0];
  let hash = 0;
  for (let i = 0; i < technicianId.length; i++) hash = technicianId.charCodeAt(i) + ((hash << 5) - hash);
  return TECH_COLORS[Math.abs(hash) % TECH_COLORS.length];
}

export default function ScheduleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<'calendar' | 'dispatch' | 'time'>('calendar');
  const [rescheduleEvent, setRescheduleEvent] = useState<any | null>(null);
  const [rescheduleHour, setRescheduleHour] = useState(9);

  const handleGeofenceArrival = useCallback((payload: GeofenceArrivalPayload) => {
    Alert.alert(
      'Arrived at Job Site',
      `You've arrived at ${payload.jobTitle}. Clock in?`,
      [
        { text: 'Not Now', style: 'cancel' },
        {
          text: 'Clock In',
          onPress: () => router.push('/schedule/time' as any),
        },
      ]
    );
  }, [router]);

  // Start GPS tracking so geofence events are received while on this screen
  useGpsTracking(true, handleGeofenceArrival);

  useEffect(() => {
    loadSchedule();
  }, []);

  const loadSchedule = async () => {
    setIsLoading(true);
    try {
      const response = await scheduleApi.getSchedule(
        new Date().toISOString().split('T')[0],
        new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0]
      );
      setEvents(response.data || []);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to load schedule');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleEvent) return;
    try {
      const newStart = new Date(rescheduleEvent.start);
      newStart.setHours(rescheduleHour, 0, 0, 0);
      const duration = rescheduleEvent.end.getTime() - rescheduleEvent.start.getTime();
      const newEnd = new Date(newStart.getTime() + duration);
      await axios.patch(`/api/v1/jobs/${rescheduleEvent.id}`, {
        scheduledStart: newStart.toISOString(),
        scheduledEnd: newEnd.toISOString(),
      });
      setRescheduleEvent(null);
      loadSchedule();
    } catch {
      Alert.alert('Error', 'Failed to reschedule job');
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
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', fontFamily: 'System' }}>
              Schedule
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', fontFamily: 'System', marginTop: 4 }}>
              View and manage your jobs
            </Text>
          </View>

          {/* View Tabs */}
          <View style={{ flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 12, padding: 4 }}>
            {(['calendar', 'dispatch', 'time'] as const).map((v) => (
              <TouchableOpacity
                key={v}
                onPress={() => setView(v)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 8,
                  backgroundColor: view === v ? '#6366f1' : 'transparent',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: view === v ? '#fff' : '#94a3b8',
                  }}
                >
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {isLoading ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color="#6366f1" />
            </View>
          ) : view === 'calendar' ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>Upcoming Jobs</Text>
              <Text style={{ fontSize: 11, color: '#94a3b8', marginBottom: 16 }}>Long-press a job to reschedule</Text>
              {formattedEvents.length === 0 ? (
                <Text style={{ color: '#64748b', textAlign: 'center', padding: 20 }}>No upcoming jobs</Text>
              ) : (
                <View style={{ gap: 12 }}>
                  {formattedEvents.slice(0, 5).map((event) => {
                    const color = getTechColor(event.technicianId);
                    return (
                      <TouchableOpacity
                        key={event.id}
                        onLongPress={() => {
                          setRescheduleHour(event.start.getHours());
                          setRescheduleEvent(event);
                        }}
                        style={{ padding: 12, backgroundColor: '#f8fafc', borderRadius: 12, borderLeftWidth: 4, borderLeftColor: color }}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>{event.title}</Text>
                        <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{event.customerName}</Text>
                        <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                          {event.start.toLocaleTimeString()} - {event.end.toLocaleTimeString()}
                        </Text>
                        {event.technicianName && (
                          <Text style={{ fontSize: 11, marginTop: 2, fontWeight: '500', color }}>{event.technicianName}</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          ) : view === 'dispatch' ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
              <View style={{ padding: 20, paddingBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>Live Locations</Text>
              </View>
              <View style={{ height: 240 }}>
                <MapView
                  style={{ flex: 1 }}
                  markers={[]}
                />
              </View>
              <View style={{ padding: 16 }}>
                <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 13 }}>
                  Technician locations will appear here
                </Text>
              </View>
            </View>
          ) : (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Time Tracker</Text>
              <GradientButton
                title="Clock In/Out"
                onPress={() => router.push('/schedule/time' as any)}
                style={{ marginTop: 8 }}
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Reschedule Modal */}
      <Modal visible={!!rescheduleEvent} transparent animationType="slide" onRequestClose={() => setRescheduleEvent(null)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>Reschedule Job</Text>
            <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>{rescheduleEvent?.title}</Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 12 }}>Select new start hour:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {Array.from({ length: 24 }, (_, h) => (
                  <TouchableOpacity
                    key={h}
                    onPress={() => setRescheduleHour(h)}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: rescheduleHour === h ? '#6366f1' : '#f1f5f9',
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: rescheduleHour === h ? '#fff' : '#475569' }}>
                      {h.toString().padStart(2, '0')}:00
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setRescheduleEvent(null)}
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center' }}
              >
                <Text style={{ fontWeight: '600', color: '#475569' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleReschedule}
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6366f1', alignItems: 'center' }}
              >
                <Text style={{ fontWeight: '600', color: '#fff' }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}