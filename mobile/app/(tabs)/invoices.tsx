import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { invoicesApi, Invoice } from '../../src/api/invoices';
import { useFocusEffect } from 'expo-router';

export default function InvoicesScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchInvoices();
    }, [])
  );

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await invoicesApi.getInvoices();
      if (res.success) setInvoices(res.data);
    } catch (e) {
      console.log('Error fetching invoices', e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return { bg: '#d1fae5', text: '#065f46' };
      case 'partial': return { bg: '#dbeafe', text: '#1e40af' };
      case 'overdue': return { bg: '#fee2e2', text: '#991b1b' };
      default: return { bg: '#fef3c7', text: '#92400e' };
    }
  };

  const renderItem = ({ item }: { item: Invoice }) => {
    const colors = getStatusColor(item.status);
    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => router.push(`/invoices/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.invoiceNumber}</Text>
          <View style={[styles.statusBadge, { backgroundColor: colors.bg }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.cardText}>Customer: {item.customer?.firstName} {item.customer?.lastName}</Text>
        <View style={styles.amountContainer}>
          <Text style={styles.amountTotal}>Total: ${Number(item.total).toFixed(2)}</Text>
          <Text style={[styles.amountDue, item.balanceDue > 0 ? styles.textRed : styles.textGray]}>
            Due: ${Number(item.balanceDue).toFixed(2)}
          </Text>
        </View>
        <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text style={styles.toolbarTitle}>Invoices</Text>
      </View>

      {loading ? (
        <View style={styles.loaderArea}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="credit-card" size={48} color="#94a3b8" />
              </View>
              <Text style={styles.emptyTitle}>No invoices yet</Text>
              <Text style={styles.emptyText}>Invoices generated from jobs will appear here</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingTop: 60 },
  toolbarTitle: { fontSize: 22, fontWeight: '700', color: '#111827' },
  loaderArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16 },
  card: { backgroundColor: '#fff', borderLeftWidth: 4, borderLeftColor: '#4f46e5', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  cardText: { fontSize: 14, color: '#4b5563', marginBottom: 6 },
  amountContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  amountTotal: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  amountDue: { fontSize: 14, fontWeight: '800' },
  textRed: { color: '#ef4444' },
  textGray: { color: '#9ca3af' },
  cardDate: { fontSize: 12, color: '#9ca3af', marginTop: 8 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48, marginTop: 100 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
});
