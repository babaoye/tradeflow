import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { invoicesApi, Invoice } from '../../src/api/invoices';
import { Ionicons } from '@expo/vector-icons';

export default function InvoiceListScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInvoices = async () => {
    try {
      const res = await invoicesApi.getInvoices();
      if (res.success) setInvoices(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchInvoices();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchInvoices();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return '#10b981';
      case 'overdue': return '#ef4444';
      case 'sent': return '#6366f1';
      default: return '#64748b';
    }
  };

  const renderItem = ({ item }: { item: Invoice }) => (
    <TouchableOpacity 
      style={styles.invoiceCard}
      onPress={() => router.push(`/invoices/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.invoiceNumber}>{item.invoiceNumber}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      
      <Text style={styles.customerName}>{item.customer?.firstName} {item.customer?.lastName}</Text>
      <Text style={styles.jobTitle}>{item.job?.title || 'General Service'}</Text>
      
      <View style={styles.cardFooter}>
        <View style={styles.dueInfo}>
          <Ionicons name="calendar-outline" size={14} color="#94a3b8" />
          <Text style={styles.footerText}>Issued: {new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>
        <Text style={styles.invoiceTotal}>${Number(item.total).toLocaleString()}</Text>
      </View>
      {Number(item.balanceDue) > 0 && (
         <View style={styles.balanceBar}>
            <View style={[styles.balanceFill, { width: `${(1 - (item.balanceDue / item.total)) * 100}%` }]} />
            <Text style={styles.balanceLabel}>${item.balanceDue} Outstanding</Text>
         </View>
      )}
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Invoicing</Text>
        <TouchableOpacity style={styles.metricsButton}>
           <Text style={styles.metricsText}>${invoices.reduce((a,c) => a + Number(c.balanceDue),0).toLocaleString()} Due</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={invoices}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={() => (
           <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={64} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>Secure the Pay</Text>
              <Text style={styles.emptySubtitle}>Completed jobs will appear here automatically for invoicing.</Text>
           </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { 
    paddingTop: 60, 
    paddingHorizontal: 20, 
    paddingBottom: 20, 
    backgroundColor: 'white', 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  title: { fontSize: 24, fontWeight: '900', color: '#0f172a' },
  metricsButton: { backgroundColor: '#fef2f2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  metricsText: { color: '#ef4444', fontSize: 13, fontWeight: '800' },
  listContent: { padding: 20, paddingBottom: 100 },
  invoiceCard: { backgroundColor: 'white', borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  invoiceNumber: { fontSize: 13, fontWeight: '800', color: '#6366f1', letterSpacing: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  customerName: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  jobTitle: { fontSize: 14, color: '#64748b', marginTop: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  dueInfo: { flexDirection: 'row', alignItems: 'center' },
  footerText: { fontSize: 12, color: '#94a3b8', marginLeft: 6, fontWeight: '600' },
  invoiceTotal: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  balanceBar: { height: 24, backgroundColor: '#f1f5f9', borderRadius: 6, marginTop: 16, overflow: 'hidden', justifyContent: 'center' },
  balanceFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#10b98120' },
  balanceLabel: { textAlign: 'center', fontSize: 10, fontWeight: '800', color: '#64748b' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#475569', marginTop: 20 },
  emptySubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 10, lineHeight: 20 }
});
