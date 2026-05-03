import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { quotesApi, Quote } from '../../src/api/quotes';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

export default function QuotesListScreen() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchQuotes = async () => {
    try {
      const res = await quotesApi.getQuotes();
      if (res.success) setQuotes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchQuotes();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchQuotes();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return '#10b981';
      case 'sent': return '#6366f1';
      case 'declined': return '#ef4444';
      default: return '#64748b';
    }
  };

  const renderItem = ({ item }: { item: Quote }) => (
    <TouchableOpacity 
      style={styles.quoteCard}
      onPress={() => router.push(`/quotes/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.quoteNumber}>{item.quoteNumber}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      
      <Text style={styles.customerName}>{item.customer?.firstName} {item.customer?.lastName}</Text>
      <Text style={styles.quoteTitle}>{item.title || 'General Estimate'}</Text>
      
      <View style={styles.cardFooter}>
        <View style={styles.optionCount}>
          <Ionicons name="layers-outline" size={14} color="#94a3b8" />
          <Text style={styles.footerText}>{item.lineItems?.options?.length || 0} Packages</Text>
        </View>
        <Text style={styles.quoteTotal}>${Number(item.total).toLocaleString()}</Text>
      </View>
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
        <Text style={styles.title}>Quotes & Estimates</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/quotes/new')}>
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={quotes}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No Quotes Yet</Text>
            <Text style={styles.emptySubtitle}>Start winning more jobs by creating professional tiered estimates.</Text>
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
  addButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#6366f1', justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: '#6366f1', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  listContent: { padding: 20, paddingBottom: 100 },
  quoteCard: { backgroundColor: 'white', borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#f1f5f9', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  quoteNumber: { fontSize: 13, fontWeight: '800', color: '#6366f1', letterSpacing: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  customerName: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  quoteTitle: { fontSize: 14, color: '#64748b', marginTop: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  optionCount: { flexDirection: 'row', alignItems: 'center' },
  footerText: { fontSize: 12, color: '#94a3b8', marginLeft: 6, fontWeight: '600' },
  quoteTotal: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#475569', marginTop: 20 },
  emptySubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 10, lineHeight: 20 }
});
