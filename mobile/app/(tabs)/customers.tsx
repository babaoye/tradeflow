import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { customersApi, Customer } from '../../src/api/customers';
import { useFocusEffect } from 'expo-router';
import { TextInput } from 'react-native';
import { Feather } from '@expo/vector-icons';

export default function CustomersScreen() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const filteredCustomers = customers.filter(c => 
    `${c.firstName} ${c.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  useFocusEffect(
    useCallback(() => {
      fetchCustomers();
    }, [])
  );

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await customersApi.getCustomers();
      if (res.success) setCustomers(res.data);
    } catch (e) {
      console.log('Error fetching customers', e);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: Customer }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => router.push(`/customers/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.firstName} {item.lastName}</Text>
        {item.tags && item.tags.length > 0 && (
          <View style={styles.tag}><Text style={styles.tagText}>{item.tags[0]}</Text></View>
        )}
      </View>
      {item.email && <Text style={styles.cardText}>{item.email}</Text>}
      {item.mobilePhone && <Text style={styles.cardText}>{item.mobilePhone}</Text>}
      <View style={styles.balanceContainer}>
        <Text style={styles.balanceTitle}>Outstanding Balance:</Text>
        <Text style={[styles.balanceAmount, item.outstandingBalance > 0 ? styles.balanceRed : styles.balanceGreen]}>
          ${Number(item.outstandingBalance).toFixed(2)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text style={styles.toolbarTitle}>Customers</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/customers/new')}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBar}>
        <Feather name="search" size={18} color="#9ca3af" />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search customers..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.loaderArea}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : (
        <FlatList
          data={filteredCustomers}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyTitle}>No customers yet</Text>
              <Text style={styles.emptyText}>Add your first customer to get started</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', paddingTop: 60 },
  toolbarTitle: { fontSize: 22, fontWeight: '700', color: '#111827' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 16, marginTop: 0, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#e5e7eb', height: 44 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16 },
  addButton: { backgroundColor: '#2563eb', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  addButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  loaderArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: '#1f2937' },
  cardText: { fontSize: 14, color: '#6b7280', marginBottom: 4 },
  tag: { backgroundColor: '#e0e7ff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  tagText: { color: '#3730a3', fontSize: 12, fontWeight: '600' },
  balanceContainer: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', flexDirection: 'row', justifyContent: 'space-between' },
  balanceTitle: { fontSize: 14, color: '#4b5563', fontWeight: '500' },
  balanceAmount: { fontSize: 14, fontWeight: '700' },
  balanceRed: { color: '#ef4444' },
  balanceGreen: { color: '#10b981' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48, marginTop: 100 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
});
