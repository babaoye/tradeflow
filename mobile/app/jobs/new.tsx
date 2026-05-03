import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { jobsApi } from '../../src/api/jobs';
import { customersApi, Customer } from '../../src/api/customers';

export default function NewJobScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [jobType, setJobType] = useState('');
  const [totalCost, setTotalCost] = useState('0');
  const [estimatedMargin, setEstimatedMargin] = useState('0');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState('0 0 * * *');
  const [saving, setSaving] = useState(false);
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    customersApi.getCustomers().then(res => {
      if (res.success) setCustomers(res.data);
    });
  }, []);

  const runAIClassification = async () => {
    if (!description) {
       Alert.alert('Missing Description', 'Please provide a job description for AI analysis.');
       return;
    }
    setIsAIProcessing(true);
    try {
      // Direct call to AI service endpoint
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/ai/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description })
      });
      const data = await response.json();
      if (data) {
        setJobType(data.trade || '');
        Alert.alert('✨ AI Suggestions', `Detected Trade: ${data.trade}\nPriority: ${data.priority}`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAIProcessing(false);
    }
  };

  const handleSave = async () => {
    if (!title || !customerId) {
      Alert.alert('Error', 'Title and Customer are required');
      return;
    }

    setSaving(true);
    try {
      const data = { 
        title, 
        description,
        customerId, 
        jobType, 
        status: 'unscheduled' as const,
        totalCost: parseFloat(totalCost) || 0,
        estimatedMargin: parseFloat(estimatedMargin) || 0,
        isRecurring,
        recurrenceRule: isRecurring ? recurrenceRule : undefined,
        recurrenceActive: isRecurring,
      };

      // Check for duplicates
      const dupRes = await jobsApi.checkDuplicate(data);
      if (dupRes.success && dupRes.data.duplicates.length > 0) {
         Alert.alert(
           'Duplicate Job Detected',
           `A similar job already exists for this customer. Do you want to proceed?`,
           [
             { text: 'Cancel', style: 'cancel' },
             { text: 'Create Anyway', onPress: () => performSave(data) }
           ]
         );
      } else {
         await performSave(data);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  const performSave = async (data: any) => {
     await jobsApi.createJob(data);
     router.back();
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>&larr; Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Job</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          <Text style={styles.saveHeaderBtn}>{saving ? '...' : 'Create'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Job Title *</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="A/C Repair" />

        <Text style={styles.label}>Description</Text>
        <View style={styles.descriptionContainer}>
           <TextInput 
             style={[styles.input, styles.textArea]} 
             value={description} 
             onChangeText={setDescription} 
             placeholder="Describe the issue..." 
             multiline
           />
           <TouchableOpacity 
             style={styles.aiBtn} 
             onPress={runAIClassification}
             disabled={isAIProcessing}
           >
             <Text style={styles.aiBtnText}>{isAIProcessing ? '...' : '✨ Suggest'}</Text>
           </TouchableOpacity>
        </View>

        <Text style={styles.label}>Customer *</Text>
        <View style={styles.customerGrid}>
          {customers.map(c => (
            <TouchableOpacity 
              key={c.id} 
              style={[styles.customerChip, customerId === c.id && styles.customerChipActive]}
              onPress={() => setCustomerId(c.id)}
            >
              <Text style={[styles.customerChipText, customerId === c.id && styles.customerChipTextActive]}>
                {c.firstName} {c.lastName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Job Type</Text>
        <TextInput style={styles.input} value={jobType} onChangeText={setJobType} placeholder="Installation" />

        <View style={styles.switchContainer}>
          <Text style={styles.label}>Make Recurring</Text>
          <TouchableOpacity 
            style={[styles.switch, isRecurring && styles.switchActive]} 
            onPress={() => setIsRecurring(!isRecurring)}
          >
            <View style={[styles.switchKnob, isRecurring && styles.switchKnobActive]} />
          </TouchableOpacity>
        </View>

        {isRecurring && (
          <View style={styles.recurrenceOptions}>
            <Text style={styles.label}>Frequency</Text>
            <View style={styles.radioGroup}>
              {[
                { label: 'Daily', value: '0 0 * * *' },
                { label: 'Weekly', value: '0 0 * * 1' },
                { label: 'Monthly', value: '0 0 1 * *' }
              ].map((opt) => (
                <TouchableOpacity 
                  key={opt.value} 
                  style={[styles.radio, recurrenceRule === opt.value && styles.radioActive]}
                  onPress={() => setRecurrenceRule(opt.value)}
                >
                  <Text style={[styles.radioText, recurrenceRule === opt.value && styles.radioTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.biSection}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Est. Cost ($)</Text>
            <TextInput style={styles.input} value={totalCost} onChangeText={setTotalCost} placeholder="0.00" keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Target Profit ($)</Text>
            <TextInput style={styles.input} value={estimatedMargin} onChangeText={setEstimatedMargin} placeholder="0.00" keyboardType="numeric" />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingTop: 60, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backButton: { },
  backText: { color: '#64748b', fontWeight: '600', fontSize: 16 },
  saveHeaderBtn: { color: '#0f172a', fontWeight: '800', fontSize: 16, backgroundColor: '#f1f5f9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  title: { fontSize: 20, fontWeight: '800', color: '#111827' },
  form: { padding: 20 },
  label: { fontSize: 12, fontWeight: '800', color: '#6b7280', marginBottom: 6, marginTop: 16, textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 14, fontSize: 16, color: '#1f2937' },
  descriptionContainer: { position: 'relative' },
  textArea: { height: 100, textAlignVertical: 'top' },
  aiBtn: { position: 'absolute', right: 10, bottom: 10, backgroundColor: '#f5f3ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#ddd6fe' },
  aiBtnText: { color: '#7c3aed', fontSize: 12, fontWeight: '700' },
  customerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  customerChip: { backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  customerChipActive: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  customerChipText: { color: '#64748b', fontSize: 14, fontWeight: '600' },
  customerChipTextActive: { color: '#fff' },
  biSection: { flexDirection: 'row', gap: 12, marginTop: 12, backgroundColor: '#fff', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  switchContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, backgroundColor: '#fff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  switch: { width: 50, height: 28, borderRadius: 14, backgroundColor: '#e2e8f0', padding: 2 },
  switchActive: { backgroundColor: '#10b981' },
  switchKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  switchKnobActive: { alignSelf: 'flex-end' },
  recurrenceOptions: { marginTop: 8, padding: 12, backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  radioGroup: { flexDirection: 'row', gap: 8, marginTop: 8 },
  radio: { flex: 1, padding: 12, backgroundColor: '#fff', borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  radioActive: { borderColor: '#10b981', backgroundColor: '#ecfdf5' },
  radioText: { fontSize: 12, color: '#64748b', fontWeight: '700' },
  radioTextActive: { color: '#065f46' }
});
