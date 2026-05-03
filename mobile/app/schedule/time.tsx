import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { scheduleApi } from '../../src/api/schedule';
import { useAuthStore } from '../../src/store/authStore';

export default function TimeTrackingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [timeEntries, setTimeEntries] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [scheduleResponse, timesheetResponse] = await Promise.all([
        scheduleApi.getSchedule(
          new Date().toISOString().split('T')[0],
          new Date().toISOString().split('T')[0]
        ),
        scheduleApi.getTimesheet(
          new Date().toISOString().split('T')[0],
          new Date().toISOString().split('T')[0]
        ),
      ]);
      setJobs(scheduleResponse.data || []);
      setTimeEntries(timesheetResponse.data || []);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClockIn = async () => {
    if (!selectedJobId) {
      Alert.alert('Error', 'Please select a job');
      return;
    }

    try {
      const Location = await import('expo-location');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Location permission is required');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      await scheduleApi.clockIn(selectedJobId, latitude, longitude);
      Alert.alert('Success', 'Clocked in successfully');
      loadData();
      setSelectedJobId('');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to clock in');
    }
  };

  const handleClockOut = async (timeEntryId: string) => {
    try {
      const Location = await import('expo-location');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Location permission is required');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      await scheduleApi.clockOut(timeEntryId, latitude, longitude, 0);
      Alert.alert('Success', 'Clocked out successfully');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to clock out');
    }
  };

  const handleSwitchTask = async (newJobId: string) => {
    if (!newJobId || openJobs.length === 0) return;
    try {
      const Location = await import('expo-location');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Location permission is required');
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      await scheduleApi.clockOut(openJobs[0].id, latitude, longitude, 0);
      await scheduleApi.clockIn(newJobId, latitude, longitude);
      Alert.alert('Success', 'Switched task successfully');
      loadData();
      setSelectedJobId('');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to switch task');
    }
  };

  const openJobs = timeEntries.filter((e) => !e.clockOut);

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0f0c29', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', fontFamily: 'System' }}>
              Time Tracker
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', fontFamily: 'System', marginTop: 4 }}>
              {currentTime.toLocaleTimeString()}
            </Text>
          </View>

          {/* Clock In Section */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Clock In</Text>
            <FloatingInput
              label="Select Job"
              value={selectedJobId ? jobs.find((j) => j.id === selectedJobId)?.title || '' : ''}
              onChangeText={(text) => {
                const job = jobs.find((j) => j.title === text);
                if (job) setSelectedJobId(job.id);
              }}
              placeholder="Select a job..."
              editable={false}
            />
            <View style={{ height: 12 }} />
            <GradientButton
              title={openJobs.length > 0 ? 'Already Clocked In' : 'Clock In'}
              onPress={handleClockIn}
              disabled={!selectedJobId || openJobs.length > 0}
              variant={openJobs.length > 0 ? 'secondary' : 'primary'}
            />
            {openJobs.length > 0 && (
              <Text style={{ fontSize: 12, color: '#f59e0b', marginTop: 8 }}>
                You are already clocked in to: {openJobs[0].job?.title}
              </Text>
            )}
          </View>

          {/* Active Time Entry */}
          {openJobs.length > 0 && (
            <View style={{ backgroundColor: '#6366f1', borderRadius: 20, padding: 20, shadowColor: '#6366f1', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 8 }}>Active Time Entry</Text>
              <Text style={{ fontSize: 14, color: '#f0f9ff', marginBottom: 4 }}>{openJobs[0].job?.title}</Text>
              <Text style={{ fontSize: 12, color: '#e0e7ff' }}>
                Started: {new Date(openJobs[0].clockIn).toLocaleTimeString()}
              </Text>
              <GradientButton
                title="Clock Out"
                onPress={() => handleClockOut(openJobs[0].id)}
                variant="secondary"
                style={{ marginTop: 12 }}
              />
              {/* Switch Task */}
              {jobs.filter((j) => j.id !== openJobs[0].jobId).length > 0 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={{ fontSize: 12, color: '#e0e7ff', marginBottom: 6 }}>Switch to another job:</Text>
                  <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, overflow: 'hidden' }}>
                    {jobs
                      .filter((j) => j.id !== openJobs[0].jobId)
                      .map((job) => (
                        <TouchableOpacity
                          key={job.id}
                          onPress={() => handleSwitchTask(job.id)}
                          style={{ paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' }}
                        >
                          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>{job.title}</Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Today's History */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Today's History</Text>
            {timeEntries.length === 0 ? (
              <Text style={{ color: '#64748b', textAlign: 'center', padding: 20 }}>No time entries today</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {timeEntries.map((entry) => (
                  <View key={entry.id} style={{ padding: 12, backgroundColor: '#f8fafc', borderRadius: 12 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>{entry.job?.title}</Text>
                    <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                      {new Date(entry.clockIn).toLocaleDateString()} • {entry.breakMinutes} min break
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#1e293b', marginTop: 2 }}>
                      {entry.totalMinutes ? formatDuration(entry.totalMinutes) : '—'}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}