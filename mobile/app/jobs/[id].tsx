import { View, Text, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Feather } from '@expo/vector-icons';
import { jobsApi, Job } from '../../src/api/jobs';
import { scheduleApi } from '../../src/api/schedule';
import { attachmentsApi } from '../../src/api/attachments';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeTimeEntryId, setActiveTimeEntryId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (id) loadJob(id);
  }, [id]);

  const loadJob = async (jobId: string) => {
    setLoading(true);
    try {
      const res = await jobsApi.getJobById(jobId);
      if (res.success) {
        setJob(res.data);
        setNoteText(res.data.notes || '');
        // Check for active time entry
        const active = res.data.timeEntries?.find(te => !te.clockOut);
        if (active) setActiveTimeEntryId(active.id);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const toggleChecklistItem = async (itemId: string, completed: boolean) => {
    if (!id) return;
    try {
       await jobsApi.updateChecklistItem(id, itemId, !completed);
       loadJob(id);
    } catch (err) {
       Alert.alert('Error', 'Failed to update checklist');
    }
  };

  const handleClockIn = async () => {
    if (!id) return;
    try {
      const res = await scheduleApi.clockIn(id, 0, 0);
      if (res.success) {
        setActiveTimeEntryId(res.data.id);
        loadJob(id); 
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to clock in');
    }
  };

  const handleClockOut = async () => {
    if (!activeTimeEntryId || !id) return;
    try {
      const res = await scheduleApi.clockOut(activeTimeEntryId, 0, 0);
      if (res.success) {
        setActiveTimeEntryId(null);
        loadJob(id);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to clock out');
    }
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      handleUpload(result.assets[0]);
    }
  };

  const handleUpload = async (asset: ImagePicker.ImagePickerAsset) => {
    setUploading(true);
    try {
      const compressed = await ImageManipulator.manipulateAsync(
        asset.uri, [{ resize: { width: 1200 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );
      await attachmentsApi.upload(id!, compressed.uri, 'visit_photo.jpg', 'image/jpeg');
      loadJob(id!);
    } catch (e) {
      Alert.alert('Error', 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const saveNotes = async () => {
     if (!id) return;
     try {
        await jobsApi.updateJob(id, { notes: noteText });
        Alert.alert('Success', 'Notes saved');
     } catch (err) {
        Alert.alert('Error', 'Failed to save notes');
     }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;
  if (!job) return <View style={styles.center}><Text>Job not found</Text></View>;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <ScrollView stickyHeaderIndices={[0]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Job Detail</Text>
          <Badge status={job.status} />
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{job.title}</Text>
          <Text style={styles.location}><Feather name="map-pin" size={14} /> {job.address}</Text>
          
          <View style={styles.statsRow}>
             <View style={styles.statItem}>
                <Text style={styles.statLabel}>SCHEDULED</Text>
                <Text style={styles.statValue}>{job.scheduledStart ? new Date(job.scheduledStart).toLocaleDateString() : 'TBD'}</Text>
             </View>
             <View style={styles.statItem}>
                <Text style={styles.statLabel}>TYPE</Text>
                <Text style={styles.statValue}>{job.jobType || 'General'}</Text>
             </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{job.description || 'No description.'}</Text>
          </View>

          <View style={styles.section}>
             <Text style={styles.sectionTitle}>Field Checklist</Text>
             <View style={styles.checklistCard}>
                {job.checklist?.map(item => (
                  <TouchableOpacity 
                    key={item.id} 
                    style={styles.checkItem}
                    onPress={() => toggleChecklistItem(item.id, item.completed)}
                  >
                    <Feather 
                      name={item.completed ? "check-square" : "square"} 
                      size={20} 
                      color={item.completed ? "#10b981" : "#94a3b8"} 
                    />
                    <Text style={[styles.checkText, item.completed && styles.checkCompleted]}>
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                ))}
             </View>
          </View>

          <View style={styles.section}>
             <Text style={styles.sectionTitle}>Attachments</Text>
             <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                <TouchableOpacity style={styles.uploadBox} onPress={handlePickImage}>
                   <Feather name="camera" size={24} color="#4f46e5" />
                   <Text style={styles.uploadText}>{uploading ? '...' : 'Add'}</Text>
                </TouchableOpacity>
                {job.attachments?.map((att, idx) => (
                   <Image key={idx} source={{ uri: att.fileUrl }} style={styles.attachmentImg} />
                ))}
             </ScrollView>
          </View>

          <View style={styles.section}>
             <Text style={styles.sectionTitle}>Operational Notes</Text>
             <TextInput 
               style={styles.noteInput}
               multiline
               placeholder="Report site conditions or issues..."
               value={noteText}
               onChangeText={setNoteText}
             />
             <TouchableOpacity style={styles.saveNoteBtn} onPress={saveNotes}>
                <Text style={styles.saveNoteText}>Save Field Notes</Text>
             </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>

      {/* Floating Action Bar */}
      <View style={styles.actionBar}>
        {!activeTimeEntryId ? (
          <TouchableOpacity style={styles.mainBtn} onPress={handleClockIn}>
            <Feather name="play" size={18} color="#fff" />
            <Text style={styles.mainBtnText}>Start Work</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.mainBtn, styles.stopBtn]} onPress={handleClockOut}>
            <Feather name="square" size={18} color="#fff" />
            <Text style={styles.mainBtnText}>Finish Work</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const Badge = ({ status }: { status: string }) => (
  <View style={[styles.badge, { backgroundColor: status === 'completed' ? '#dcfce7' : '#e0e7ff' }]}>
    <Text style={[styles.badgeText, { color: status === 'completed' ? '#166534' : '#4338ca' }]}>
      {status.toUpperCase()}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 16, paddingTop: 60, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  content: { padding: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  location: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 20, marginBottom: 24, backgroundColor: '#fff', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  statItem: { flex: 1 },
  statLabel: { fontSize: 10, fontWeight: '700', color: '#94a3b8', marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '700', color: '#334155' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1e293b', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  description: { fontSize: 15, color: '#475569', lineHeight: 24 },
  checklistCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9', padding: 12 },
  checkItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  checkText: { fontSize: 15, color: '#334155', fontWeight: '500' },
  checkCompleted: { color: '#94a3b8', textDecorationLine: 'line-through' },
  uploadBox: { width: 100, height: 100, borderRadius: 16, backgroundColor: '#eef2ff', borderStyle: 'dashed', borderWidth: 2, borderColor: '#c7d2fe', justifyContent: 'center', alignItems: 'center' },
  uploadText: { fontSize: 12, color: '#4f46e5', fontWeight: '700', marginTop: 4 },
  attachmentImg: { width: 100, height: 100, borderRadius: 16, backgroundColor: '#f1f5f9' },
  noteInput: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', padding: 16, height: 120, fontSize: 15, color: '#334155' },
  saveNoteBtn: { marginTop: 12, backgroundColor: '#4f46e5', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveNoteText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionBar: { position: 'absolute', bottom: 30, left: 20, right: 20 },
  mainBtn: { backgroundColor: '#0f172a', height: 56, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  stopBtn: { backgroundColor: '#ef4444' },
  mainBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' }
});

