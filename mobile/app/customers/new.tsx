import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { customersApi } from '../../src/api/customers';

export default function NewCustomerScreen() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobilePhone, setMobilePhone] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!firstName || !lastName) {
      Alert.alert('Error', 'First and last name are required');
      return;
    }

    setSaving(true);
    try {
      const data = { firstName, lastName, email, mobilePhone, tags: [] };
      const dupRes = await customersApi.checkDuplicate(data);
      if (dupRes.success && dupRes.data.length > 0) {
        Alert.alert(
          'Duplicate Warning',
          'Found matching active customers. Proceed?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Save Anyway', 
              onPress: async () => {
                await customersApi.createCustomer(data);
                router.back();
              }
            }
          ]
        );
      } else {
        await customersApi.createCustomer(data);
        router.back();
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>&larr; Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Customer</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>First Name *</Text>
        <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholder="John" />

        <Text style={styles.label}>Last Name *</Text>
        <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholder="Doe" />

        <Text style={styles.label}>Email Address</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="john@example.com" keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.label}>Mobile Phone</Text>
        <TextInput style={styles.input} value={mobilePhone} onChangeText={setMobilePhone} placeholder="555-555-5555" keyboardType="phone-pad" />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Customer'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingTop: 60, flexDirection: 'row', alignItems: 'center' },
  backButton: { marginRight: 16 },
  backText: { color: '#ef4444', fontWeight: '600', fontSize: 16 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#111827' },
  form: { padding: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, color: '#1f2937' },
  saveButton: { backgroundColor: '#2563eb', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
