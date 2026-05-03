import { View, Text, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { customersApi, Customer } from '../../src/api/customers';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchCustomer(id as string);
  }, [id]);

  const fetchCustomer = async (customerId: string) => {
    try {
      const res = await customersApi.getCustomerById(customerId);
      if (res.success) setCustomer(res.data);
    } catch (e) {
      console.log('Error fetching customer', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2563eb" /></View>;
  }

  if (!customer) {
    return <View style={styles.center}><Text>Customer not found.</Text></View>;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>&larr; Back</Text>
        </TouchableOpacity>
        <Text style={styles.name}>{customer.firstName} {customer.lastName}</Text>
        {customer.tags && customer.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            {customer.tags.map((tag, i) => (
              <View key={i} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact Info</Text>
        <Text style={styles.infoText}>Email: {customer.email || 'N/A'}</Text>
        <Text style={styles.infoText}>Phone: {customer.mobilePhone || 'N/A'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Financials</Text>
        <Text style={styles.infoText}>Total Billed: ${Number(customer.totalBilled).toFixed(2)}</Text>
        <Text style={[styles.infoText, { fontWeight: '700', color: customer.outstandingBalance > 0 ? '#ef4444' : '#10b981' }]}>
          Outstanding Balance: ${Number(customer.outstandingBalance).toFixed(2)}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Jobs History ({customer.jobs?.length || 0})</Text>
        {customer.jobs?.map((job: any) => (
          <View key={job.id} style={styles.jobCard}>
            <View style={styles.jobHeader}>
              <Text style={styles.jobTitle}>{job.title}</Text>
              <Text style={styles.jobStatus}>{job.status}</Text>
            </View>
            <Text style={styles.jobDate}>{new Date(job.createdAt).toLocaleDateString()}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingTop: 60 },
  backButton: { marginBottom: 12 },
  backText: { color: '#2563eb', fontWeight: '600', fontSize: 16 },
  name: { fontSize: 26, fontWeight: 'bold', color: '#111827', marginBottom: 8 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tag: { backgroundColor: '#e0e7ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  tagText: { color: '#3730a3', fontSize: 14, fontWeight: '600' },
  section: { margin: 16, padding: 16, backgroundColor: '#fff', borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginBottom: 12 },
  infoText: { fontSize: 16, color: '#4b5563', marginBottom: 6 },
  jobCard: { padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8, marginBottom: 8 },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  jobTitle: { fontWeight: '600', fontSize: 16, color: '#1f2937' },
  jobStatus: { fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', color: '#6b7280' },
  jobDate: { fontSize: 12, color: '#9ca3af' },
});
