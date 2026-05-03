import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { Feather } from '@expo/vector-icons';
import { quotesApi, Quote } from '../../src/api/quotes';
import { useFocusEffect } from 'expo-router';

export default function QuotesScreen() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchQuotes();
    }, [])
  );

  const fetchQuotes = async () => {
    setLoading(true);
    try {
      const res = await quotesApi.getQuotes();
      if (res.success) setQuotes(res.data);
    } catch (e) {
      console.log('Error fetching quotes', e);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: Quote }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => router.push(`/quotes/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.cardText}>Customer: {item.customer?.firstName} {item.customer?.lastName}</Text>
      <Text style={styles.cardTotal}>Total: ${Number(item.total).toFixed(2)}</Text>
      <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text style={styles.toolbarTitle}>Quotes</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/quotes/new')}>
          <Text style={styles.addButtonText}>+ New Quote</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderArea}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="file-text" size={48} color="#94a3b8" />
              </View>
              <Text style={styles.emptyTitle}>No quotes yet</Text>
              <Text style={styles.emptyText}>Create your first quote to get started</Text>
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
  addButton: { backgroundColor: '#2563eb', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  addButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  loaderArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: '#1f2937', flex: 1 },
  statusBadge: { backgroundColor: '#e0e7ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { color: '#3730a3', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  cardText: { fontSize: 14, color: '#4b5563', marginBottom: 4 },
  cardTotal: { fontSize: 16, fontWeight: '700', color: '#10b981', marginTop: 4 },
  cardDate: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48, marginTop: 100 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
});
