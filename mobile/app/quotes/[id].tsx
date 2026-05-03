import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { quotesApi, Quote, QuoteOption } from '../../src/api/quotes';
import { customersApi, Customer } from '../../src/api/customers';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function QuoteBuilderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const isEdit = id !== 'new';

  const [loading, setLoading] = useState(isEdit);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState<QuoteOption[]>([
    { name: 'Standard Package', isRecommended: true, lineItems: [{ id: '1', description: 'Primary Service', quantity: 1, unitPrice: 0, costPrice: 0, amount: 0 }], total: 0 }
  ]);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const custRes = await customersApi.getCustomers();
      if (custRes.success) setCustomers(custRes.data);

      if (isEdit) {
        const quoteRes = await quotesApi.getQuoteById(id as string);
        if (quoteRes.success) {
          const q = quoteRes.data;
          setSelectedCustomerId(q.customerId);
          setTitle(q.title);
          setOptions(q.lineItems?.options || []);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const updateOptionPrice = (val: string) => {
    const price = parseFloat(val) || 0;
    const newOptions = [...options];
    newOptions[selectedOptionIdx].lineItems[0].unitPrice = price;
    newOptions[selectedOptionIdx].lineItems[0].amount = price;
    newOptions[selectedOptionIdx].total = price;
    setOptions(newOptions);
  };

  const handleSave = async () => {
    if (!selectedCustomerId) return Alert.alert('Error', 'Please select a customer');
    
    setLoading(true);
    try {
      const data = {
        customerId: selectedCustomerId,
        title,
        options
      };

      if (isEdit) {
        await quotesApi.updateQuote(id as string, data);
      } else {
        await quotesApi.createQuote(data);
      }
      router.back();
    } catch (e) {
      Alert.alert('Error', 'Failed to save quote');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!isEdit) return Alert.alert('Info', 'Please save the quote first');
    Alert.alert('Send Quote', 'Send this quote to the customer via SMS & Email?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send', onPress: async () => {
        setLoading(true);
        try {
          await quotesApi.sendQuote(id as string);
          Alert.alert('Success', 'Quote sent successfully');
        } catch (e) {
          Alert.alert('Error', 'Failed to send');
        } finally {
          setLoading(false);
        }
      }}
    ]);
  };

  if (loading && !options.length) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#6366f1" /></View>;
  }

  const currentOpt = options[selectedOptionIdx];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{isEdit ? 'Edit Estimate' : 'New Estimate'}</Text>
        <TouchableOpacity onPress={handleSend} disabled={!isEdit} style={{ opacity: isEdit ? 1 : 0.3 }}><Ionicons name="paper-plane-outline" size={24} color="#6366f1" /></TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.label}>CUSTOMER</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.customerList}>
            {customers.map(c => (
              <TouchableOpacity 
                key={c.id} 
                onPress={() => setSelectedCustomerId(c.id)}
                style={[styles.customerChip, selectedCustomerId === c.id && styles.activeChip]}
              >
                <Text style={[styles.chipText, selectedCustomerId === c.id && styles.activeChipText]}>{c.firstName} {c.lastName}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>PROJECT TITLE</Text>
          <TextInput 
            style={styles.input}
            placeholder="e.g. Living Room Lighting Upgrade"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>ESTIMATE TIERS</Text>
            <TouchableOpacity onPress={() => setOptions([...options, { name: 'Platinum Upgrade', lineItems: [{ id: String(Date.now()), description: 'Premium Service', quantity: 1, unitPrice: 0, costPrice: 0, amount: 0 }], total: 0 }])}>
              <Text style={styles.addText}>+ ADD TIER</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.tierContainer}>
            {options.map((opt, idx) => (
              <TouchableOpacity 
                key={idx} 
                onPress={() => setSelectedOptionIdx(idx)}
                style={[styles.tierTab, selectedOptionIdx === idx && styles.activeTierTab]}
              >
                <Text style={[styles.tierTabText, selectedOptionIdx === idx && styles.activeTierTabText]}>{opt.name}</Text>
                {selectedOptionIdx === idx && <View style={styles.activeIndicator} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <LinearGradient colors={['#ffffff', '#f8fafc']} style={styles.optionCard}>
          <View style={styles.cardHeader}>
            <TextInput 
              style={styles.tierNameInput}
              value={currentOpt.name}
              onChangeText={(val) => {
                const newOpts = [...options];
                newOpts[selectedOptionIdx].name = val;
                setOptions(newOpts);
              }}
            />
            <TouchableOpacity style={styles.recommendedToggle} onPress={() => {
              const newOpts = [...options];
              newOpts[selectedOptionIdx].isRecommended = !newOpts[selectedOptionIdx].isRecommended;
              setOptions(newOpts);
            }}>
              <Ionicons name={currentOpt.isRecommended ? "star" : "star-outline"} size={20} color={currentOpt.isRecommended ? "#f59e0b" : "#cbd5e1"} />
            </TouchableOpacity>
          </View>

          <View style={styles.pricingSection}>
            <Text style={styles.priceLabel}>PACKAGE PRICE ($)</Text>
            <TextInput 
              style={styles.priceInput}
              keyboardType="decimal-pad"
              placeholder="0.00"
              defaultValue={currentOpt.total.toString()}
              onBlur={(e) => updateOptionPrice(e.nativeEvent.text)}
            />
          </View>

          <View style={styles.marginSection}>
             <View style={styles.marginBadge}>
                <Text style={styles.marginText}>EST. MARGIN: 45%</Text>
             </View>
             <Text style={styles.helperText}>Calculated based on standard labor/material overhead.</Text>
          </View>
        </LinearGradient>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.saveButtonText}>{isEdit ? 'Update Estimate' : 'Generate Estimate'}</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  content: { flex: 1, padding: 20 },
  section: { marginBottom: 24 },
  label: { fontSize: 11, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 12 },
  input: { backgroundColor: '#f8fafc', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: '600', color: '#1e293b', borderWidth: 1, borderColor: '#f1f5f9' },
  customerList: { flexDirection: 'row' },
  customerChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: '#f8fafc', marginRight: 8, borderWidth: 1, borderColor: '#f1f5f9' },
  activeChip: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  chipText: { fontSize: 14, fontWeight: '700', color: '#64748b' },
  activeChipText: { color: 'white' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addText: { fontSize: 11, fontWeight: '900', color: '#6366f1' },
  tierContainer: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  tierTab: { paddingBottom: 8, marginRight: 20, position: 'relative' },
  activeTierTab: {},
  tierTabText: { fontSize: 14, fontWeight: '700', color: '#94a3b8' },
  activeTierTabText: { color: '#6366f1' },
  activeIndicator: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: '#6366f1', borderRadius: 2 },
  optionCard: { marginTop: 10, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#f1f5f9', elevation: 4, shadowColor: '#6366f1', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  tierNameInput: { fontSize: 20, fontWeight: '900', color: '#0f172a', flex: 1 },
  recommendedToggle: { padding: 8 },
  pricingSection: { marginBottom: 20 },
  priceLabel: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 8 },
  priceInput: { fontSize: 40, fontWeight: '900', color: '#0f172a' },
  marginSection: { padding: 16, backgroundColor: '#f0f9ff', borderRadius: 16 },
  marginBadge: { backgroundColor: '#0ea5e9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 8 },
  marginText: { color: 'white', fontSize: 10, fontWeight: '900' },
  helperText: { fontSize: 11, color: '#0369a1', lineHeight: 16 },
  saveButton: { backgroundColor: '#0f172a', borderRadius: 18, padding: 20, alignItems: 'center', marginTop: 30, marginBottom: 50 },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: '800' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
