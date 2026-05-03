import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapView } from '../../src/components/ui/MapView';
import { gpsApi, GpsHistoryEntry } from '../../src/api/gps';
import { useAuthStore } from '../../src/store/authStore';
import { Feather } from '@expo/vector-icons';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toIsoDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function todayIso(): string {
  return toIsoDate(new Date());
}

function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toIsoDate(d);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatDate(iso: string): string {
  return new Date(iso + 'T00:00:00').toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GpsHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const [history, setHistory] = useState<GpsHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchHistory();
    }
  }, [selectedDate, user?.id]);

  const fetchHistory = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const res = await gpsApi.getHistory(user.id, { date: selectedDate, limit: 500 });
      const entries = (res.data as any) ?? [];
      setHistory(Array.isArray(entries) ? entries : []);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load GPS history');
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Map markers ───────────────────────────────────────────────────────────

  const markers = history.map((entry, idx) => ({
    id: entry.id,
    lat: entry.latitude,
    lng: entry.longitude,
    title:
      idx === 0
        ? 'Start'
        : idx === history.length - 1
        ? 'End'
        : `#${idx + 1}`,
    description: formatTime(entry.recorded_at),
  }));

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          {/* Header */}
          <View>
            <Text style={styles.title}>GPS History</Text>
            <Text style={styles.subtitle}>Your location check-ins</Text>
          </View>

          {/* Date selector */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Select Date</Text>
            <View style={styles.dateRow}>
              {[
                { label: 'Today', value: todayIso() },
                { label: 'Yesterday', value: yesterdayIso() },
              ].map(({ label, value }) => (
                <TouchableOpacity
                  key={value}
                  onPress={() => setSelectedDate(value)}
                  style={[
                    styles.dateButton,
                    selectedDate === value && styles.dateButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      selectedDate === value && styles.dateButtonTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.selectedDateLabel}>{formatDate(selectedDate)}</Text>
          </View>

          {/* Loading */}
          {isLoading && (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={styles.loadingText}>Loading history...</Text>
            </View>
          )}

          {/* Empty state */}
          {!isLoading && history.length === 0 && (
            <View style={styles.emptyCard}>
              <Feather name="map-pin" size={40} color="#94a3b8" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>No GPS data</Text>
              <Text style={styles.emptySubtitle}>
                No location records found for this day.
              </Text>
            </View>
          )}

          {/* Results */}
          {!isLoading && history.length > 0 && (
            <>
              {/* Summary */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Summary</Text>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue}>{history.length}</Text>
                    <Text style={styles.summaryLabel}>Locations</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue} numberOfLines={1}>
                      {formatTime(history[0].recorded_at)}
                    </Text>
                    <Text style={styles.summaryLabel}>First</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue} numberOfLines={1}>
                      {formatTime(history[history.length - 1].recorded_at)}
                    </Text>
                    <Text style={styles.summaryLabel}>Last</Text>
                  </View>
                </View>
              </View>

              {/* Map */}
              <View style={styles.mapCard}>
                <Text style={[styles.cardTitle, { padding: 16, paddingBottom: 8 }]}>
                  Route Map
                </Text>
                <View style={styles.mapContainer}>
                  <MapView markers={markers} style={styles.map} />
                </View>
              </View>

              {/* Location list */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Location Entries</Text>
                <View style={styles.entryList}>
                  {history.map((entry, idx) => (
                    <View key={entry.id} style={styles.entryRow}>
                      <View style={styles.entryIndex}>
                        <Text style={styles.entryIndexText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.entryDetails}>
                        <Text style={styles.entryTime}>
                          {formatTime(entry.recorded_at)}
                        </Text>
                        <Text style={styles.entryCoords}>
                          {entry.latitude.toFixed(5)}, {entry.longitude.toFixed(5)}
                        </Text>
                        {entry.accuracy != null && (
                          <Text style={styles.entryAccuracy}>
                            ±{entry.accuracy.toFixed(0)} m
                          </Text>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  inner: {
    padding: 24,
    gap: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(199,210,254,0.8)',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  dateButtonActive: {
    backgroundColor: '#6366f1',
  },
  dateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  dateButtonTextActive: {
    color: '#fff',
  },
  selectedDateLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 8,
    textAlign: 'center',
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  loadingText: {
    color: 'rgba(199,210,254,0.8)',
    fontSize: 14,
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6366f1',
  },
  summaryLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#e2e8f0',
  },
  mapCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  mapContainer: {
    height: 240,
  },
  map: {
    flex: 1,
  },
  entryList: {
    gap: 10,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  entryIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  entryIndexText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366f1',
  },
  entryDetails: {
    flex: 1,
  },
  entryTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  entryCoords: {
    fontSize: 12,
    color: '#64748b',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  entryAccuracy: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
});
