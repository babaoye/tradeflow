import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { database } from '../../src/db';
import { Q } from '@nozbe/watermelondb';
import { Feather } from '@expo/vector-icons';

export default function ScheduleScreen() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const subscription = database.get('jobs')
      .query(Q.sortBy('scheduled_start', Q.asc))
      .observe()
      .subscribe((data) => {
        setJobs(data);
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

  const renderJob = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.jobCard} 
      onPress={() => router.push(`/jobs/${item.id}`)}
    >
      <View style={styles.timeBlock}>
        <Text style={styles.timeText}>
          {item.scheduledStart ? new Date(item.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
        </Text>
      </View>
      <View style={styles.infoBlock}>
        <Text style={styles.jobTitle}>{item.title}</Text>
        <Text style={styles.customerName}>{item.address}</Text>
      </View>
      <Feather name="chevron-right" size={20} color="#cbd5e1" />
    </TouchableOpacity>
  );

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color="#2563eb" />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Schedule</Text>
        <Text style={styles.subtitle}>{jobs.length} total assignments</Text>
      </View>
      
      <FlatList
        data={jobs}
        renderItem={renderJob}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="calendar" size={48} color="#94a3b8" />
            <Text style={styles.emptyText}>No jobs scheduled</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  list: { padding: 16 },
  jobCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  timeBlock: { width: 70, borderRightWidth: 1, borderRightColor: '#f1f5f9', marginRight: 16 },
  timeText: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
  infoBlock: { flex: 1 },
  jobTitle: { fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 2 },
  customerName: { fontSize: 13, color: '#64748b' },
  empty: { alignItems: 'center', marginTop: 100, gap: 12 },
  emptyText: { color: '#64748b', fontSize: 16 }
});
