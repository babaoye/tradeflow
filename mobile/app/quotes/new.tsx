import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { quotesApi } from '../../src/api/quotes';
import { customersApi, Customer } from '../../src/api/customers';

export default function NewQuoteScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('0');
  const [cost, setCost] = useState('0');
  const [saving, setSaving] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    customersApi.getCustomers().then(res => {
      if (res.success) setCustomers(res.data);
    });
  }, []);

  const handleSave = async () => {
    if (!title || !customerId) {
      Alert.alert('Error', 'Title and Customer are required');
      return;
    }

    setSaving(true);
    try {
      // Simplified single item creation for mobile MVP
      const numQty = parseFloat(quantity) || 1;
      const numPrice = parseFloat(price) || 0;
      const numCost = parseFloat(cost) || 0;
      
      const payload: any = {
        title,
        customerId,
        description,
        status: 'draft',
        lineItems: [{
           description: 'Labor & Materials',
           quantity: numQty,
           unitPrice: numPrice,
           costPrice: numCost,
           amount: numQty * numPrice,
           id: `li-${Date.now()}`
        }],
        subtotal: numQty * numPrice,
        total: numQty * numPrice,
        totalCost: numQty * numCost,
        estimatedMargin: (numQty * numPrice) - (numQty * numCost)
      };

      await quotesApi.createQuote(payload);
      router.back();
    } catch (e) {
      Alert.alert('Error', 'Failed to create quote');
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
        <Text style={styles.title}>New Quote</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Quote Title *</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Plumbing Repair Estimate" />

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

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, { minHeight: 80 }]} multiline value={description} onChangeText={setDescription} placeholder="Work to be done..." />

        <Text style={styles.label}>Quoted Price ($)</Text>
        <TextInput style={styles.input} value={price} onChangeText={setPrice} placeholder="0.00" keyboardType="numeric" />

        <Text style={styles.label}>Estimated Cost ($)</Text>
        <TextInput style={styles.input} value={cost} onChangeText={setCost} placeholder="0.00" keyboardType="numeric" />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Create Quote'}</Text>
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
  customerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  customerChip: { backgroundColor: '#f3f4f6', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb' },
  customerChipActive: { backgroundColor: '#e0e7ff', borderColor: '#4f46e5' },
  customerChipText: { color: '#4b5563', fontSize: 14, fontWeight: '500' },
  customerChipTextActive: { color: '#4f46e5', fontWeight: '700' },
  saveButton: { backgroundColor: '#2563eb', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
