import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { reportsApi, DashboardSummary } from '../../src/api/reports';
import { scheduleApi } from '../../src/api/schedule';
import { Feather } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { io } from 'socket.io-client';
import { Platform } from 'react-native';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? (
  Platform.OS === 'android' ? 'http://10.0.2.2:3000/api/v1' : 'http://localhost:3000/api/v1'
);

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

function todayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getStatusBg(status: string): string {
  switch (status) {
    case 'in_progress': return '#dbeafe';
    case 'completed': return '#dcfce7';
    case 'cancelled': return '#fee2e2';
    default: return '#f3f4f6';
  }
}

function getActivityIcon(type: string): string {
  switch (type) {
    case 'job': return 'tool';
    case 'payment': return 'credit-card';
    case 'quote': return 'file-text';
    default: return 'bell';
  }
}

function getActivityColor(type: string): string {
  switch (type) {
    case 'job': return '#3b82f6';
    case 'payment': return '#10b981';
    case 'quote': return '#f59e0b';
    default: return '#6b7280';
  }
}

// ─── Dashboard Screen ─────────────────────────────────────────────────────────

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [todaysJobs, setTodaysJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const [unreadCount, setUnreadCount] = useState(0);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const today = todayDateString();
      const [dashRes, schedRes] = await Promise.allSettled([
        reportsApi.getDashboard(),
        scheduleApi.getSchedule(today, today),
      ]);

      if (dashRes.status === 'fulfilled') {
        setSummary(dashRes.value.data);
      } else {
        setError('Failed to load dashboard data');
      }

      if (schedRes.status === 'fulfilled') {
        setTodaysJobs((schedRes.value as any).data ?? []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();

      // Phase 4.3: Real-time Socket Listener
      const socket = io(BASE_URL.replace('/api/v1', ''), {
        auth: { token: useAuthStore.getState().accessToken }
      });

      socket.on('notification', (notif) => {
        setUnreadCount(prev => prev + 1);
        setLastSync(new Date());
      });

      return () => {
        socket.disconnect();
      };
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>
              {greeting()}, {user?.firstName ?? 'there'} 👋
            </Text>
            <Text style={styles.date}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>
          <View style={styles.headerIcons}>
            <Link href="/notifications" asChild>
              <TouchableOpacity style={styles.iconButton}>
                <Feather name="bell" size={22} color="#374151" />
                {unreadCount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount}</Text></View>}
              </TouchableOpacity>
            </Link>
          </View>
        </View>
        
        <View style={styles.syncStatus}>
          <View style={[styles.syncDot, { backgroundColor: refreshing ? '#3b82f6' : '#10b981' }]} />
          <Text style={styles.syncText}>
            {refreshing ? 'Syncing...' : `Last synced: ${lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
          </Text>
        </View>
      </View>

      {/* Error Banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity onPress={() => { setLoading(true); loadData(); }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Stat Cards */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading dashboard…</Text>
        </View>
      ) : (
        <View style={styles.statsGrid}>
          <StatCard label="Jobs Today" value={String(summary?.jobs_today ?? 0)} icon="🔧" />
          <StatCard label="Jobs This Month" value={String(summary?.jobs_this_month ?? 0)} icon="📋" />
          <StatCard label="Revenue" value={formatCurrency(summary?.revenue_this_month ?? 0)} icon="💰" />
          <StatCard
            label="Outstanding"
            value={formatCurrency(summary?.outstanding_invoices ?? 0)}
            subValue={`${summary?.outstanding_count ?? 0} invoice${(summary?.outstanding_count ?? 0) !== 1 ? 's' : ''}`}
            icon="📄"
          />
        </View>
      )}

      {/* Today's Jobs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Jobs</Text>
        {loading ? (
          <View style={styles.skeletonCard} />
        ) : todaysJobs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No jobs scheduled for today</Text>
          </View>
        ) : (
          todaysJobs.map((job) => (
            <View key={job.id} style={styles.jobCard}>
              <View style={styles.jobCardHeader}>
                <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusBg(job.status) }]}>
                  <Text style={styles.statusText}>{formatStatus(job.status)}</Text>
                </View>
              </View>
              {(job.customer?.firstName || job.customer?.lastName) && (
                <Text style={styles.jobMeta}>👤 {job.customer.firstName} {job.customer.lastName}</Text>
              )}
              {job.scheduledStart && (
                <Text style={styles.jobMeta}>
                  🕐 {new Date(job.scheduledStart).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </Text>
              )}
            </View>
          ))
        )}
      </View>

      {/* Recent Activity */}
      {!loading && (summary?.recent_activity ?? []).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.card}>
            {summary!.recent_activity.map((item, index) => (
              <View 
                key={index} 
                style={[
                  styles.activityRow,
                  index < summary!.recent_activity.length - 1 && styles.activityRowBorder
                ]}
              >
                <View style={[styles.activityIcon, { backgroundColor: getActivityColor(item.type) }]}>
                  <Feather 
                    name={getActivityIcon(item.type) as any} 
                    size={14} 
                    color="#fff" 
                  />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityTitle}>{item.title}</Text>
                  <Text style={styles.activityDesc}>{item.description}</Text>
                  <Text style={styles.activityTime}>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Technician Utilization */}
      {!loading && (summary?.technician_utilization ?? []).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Technician Utilization</Text>
          <Text style={styles.sectionSubtitle}>Hours worked this month</Text>
          <View style={styles.card}>
            {summary!.technician_utilization.map((tech, index) => {
              const maxMinutes = Math.max(...summary!.technician_utilization.map((t) => t.total_minutes), 1);
              const pct = (tech.total_minutes / maxMinutes) * 100;
              return (
                <View
                  key={tech.userId}
                  style={[styles.techRow, index < summary!.technician_utilization.length - 1 && styles.techRowBorder]}
                >
                  <View style={styles.techAvatar}>
                    <Text style={styles.techAvatarText}>{tech.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.techInfo}>
                    <View style={styles.techNameRow}>
                      <Text style={styles.techName} numberOfLines={1}>{tech.name}</Text>
                      <Text style={styles.techHours}>{minutesToHours(tech.total_minutes)}</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%` as any }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.bottomPad} />
    </ScrollView>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon: string;
}

function StatCard({ label, value, subValue, icon }: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {subValue && <Text style={styles.statSubValue}>{subValue}</Text>}
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 16, paddingTop: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerIcons: { flexDirection: 'row', gap: 8 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  badge: { position: 'absolute', top: 8, right: 8, backgroundColor: '#ef4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  greeting: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  date: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  syncStatus: { flexDirection: 'row', alignItems: 'center', marginTop: 12, backgroundColor: '#f8fafc', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  syncDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  syncText: { fontSize: 11, color: '#64748b', fontWeight: '500' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1, margin: 16, borderRadius: 12, padding: 12 },
  errorText: { color: '#dc2626', fontSize: 14, flex: 1 },
  retryText: { color: '#dc2626', fontWeight: '600', fontSize: 14, marginLeft: 8, textDecorationLine: 'underline' },
  loaderContainer: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  loadingText: { color: '#6b7280', fontSize: 14 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 12 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 16, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  statIcon: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#2563eb', textAlign: 'center' },
  statSubValue: { fontSize: 11, color: '#9ca3af', marginTop: 2, textAlign: 'center' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 4, textAlign: 'center' },
  section: { marginHorizontal: 16, marginTop: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: '#9ca3af', marginBottom: 12 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  skeletonCard: { height: 80, backgroundColor: '#e5e7eb', borderRadius: 16, marginBottom: 12 },
  emptyState: { backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center' },
  emptyIcon: { fontSize: 32, marginBottom: 8 },
  emptyText: { color: '#9ca3af', fontSize: 14, textAlign: 'center' },
  jobCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  jobCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  jobTitle: { fontSize: 16, fontWeight: '600', color: '#1f2937', flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '700', color: '#374151', textTransform: 'uppercase' },
  jobMeta: { fontSize: 13, color: '#4b5563', marginBottom: 4 },
  techRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  techRowBorder: { borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  techAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center', marginRight: 12, flexShrink: 0 },
  techAvatarText: { color: '#4f46e5', fontWeight: '700', fontSize: 14 },
  techInfo: { flex: 1 },
  techNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  techName: { fontSize: 14, fontWeight: '500', color: '#374151', flex: 1 },
  techHours: { fontSize: 13, color: '#6b7280', marginLeft: 8 },
  progressTrack: { height: 6, backgroundColor: '#f3f4f6', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#6366f1', borderRadius: 3 },
  activityRow: { flexDirection: 'row', paddingVertical: 12 },
  activityRowBorder: { borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  activityIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  activityInfo: { flex: 1 },
  activityTitle: { fontSize: 14, fontWeight: '600', color: '#1f2937' },
  activityDesc: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  activityTime: { fontSize: 11, color: '#9ca3af', marginTop: 4 },
  bottomPad: { height: 32 },
});
