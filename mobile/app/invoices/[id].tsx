import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Share } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { invoicesApi, Invoice } from '../../src/api/invoices';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInvoice();
  }, [id]);

  const loadInvoice = async () => {
    try {
      const res = await invoicesApi.getInvoiceById(id as string);
      if (res.success) setInvoice(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    Alert.alert('Issue Invoice', 'Send this invoice to the customer via SMS & Email?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send', onPress: async () => {
        setLoading(true);
        try {
          await invoicesApi.sendInvoice(id as string);
          Alert.alert('Success', 'Invoice issued successfully');
          loadInvoice();
        } catch (e) {
          Alert.alert('Error', 'Failed to send');
        } finally {
          setLoading(false);
        }
      }}
    ]);
  };

  const handleShare = async () => {
     if (!invoice) return;
     try {
       await Share.share({
         message: `Invoice ${invoice.invoiceNumber} from TradeFlow Business. Total: $${invoice.total}. Pay here: [Link]`,
       });
     } catch (e) {}
  };

  if (loading && !invoice) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#6366f1" /></View>;
  }

  if (!invoice) return <View style={styles.centered}><Text>Invoice not found</Text></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{invoice.invoiceNumber}</Text>
        <TouchableOpacity onPress={handleShare}><Ionicons name="share-outline" size={24} color="#6366f1" /></TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#ffffff', '#f8fafc']} style={styles.invoiceBody}>
           <View style={styles.billingSection}>
              <View>
                 <Text style={styles.label}>CLIENT</Text>
                 <Text style={styles.clientName}>{invoice.customer?.firstName} {invoice.customer?.lastName}</Text>
                 <Text style={styles.clientAddress}>{invoice.customer?.address || 'Service Location'}</Text>
              </View>
              <View style={[styles.statusTag, { backgroundColor: invoice.status === 'paid' ? '#10b98120' : '#fef2f2' }]}>
                 <Text style={[styles.statusTagText, { color: invoice.status === 'paid' ? '#10b981' : '#ef4444' }]}>{invoice.status.toUpperCase()}</Text>
              </View>
           </View>

           <View style={styles.lineItemsContainer}>
              <Text style={styles.label}>BILLABLE SERVICES</Text>
              {invoice.lineItems?.map((item, idx) => (
                 <View key={idx} style={styles.lineItem}>
                    <View style={styles.itemInfo}>
                       <Text style={styles.itemDesc}>{item.description}</Text>
                       <Text style={styles.itemMeta}>Qty: {item.quantity} × ${item.unitPrice}</Text>
                    </View>
                    <Text style={styles.itemAmount}>${item.amount}</Text>
                 </View>
              ))}
           </View>

           <View style={styles.totalSection}>
              <View style={styles.totalRow}>
                 <Text style={styles.totalLabel}>SUBTOTAL</Text>
                 <Text style={styles.totalValue}>${invoice.subtotal}</Text>
              </View>
              <View style={[styles.totalRow, styles.grandTotalRow]}>
                 <Text style={styles.grandTotalLabel}>TOTAL DUE</Text>
                 <Text style={styles.grandTotalValue}>${invoice.total}</Text>
              </View>
           </View>
        </LinearGradient>

        <View style={styles.actionSection}>
           <TouchableOpacity style={styles.sendButton} onPress={handleSend} disabled={loading}>
              <Ionicons name="paper-plane" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.sendButtonText}>Send to Customer</Text>
           </TouchableOpacity>
           
           <TouchableOpacity style={styles.recordButton} onPress={() => Alert.alert('Payment', 'Record manual payment functionality is available on Web dashboard.')}>
              <Text style={styles.recordButtonText}>Record Manual Payment</Text>
           </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  content: { flex: 1, padding: 20 },
  invoiceBody: { borderRadius: 32, padding: 24, borderWidth: 1, borderColor: '#f1f5f9', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 20 },
  billingSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 30 },
  label: { fontSize: 10, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 8 },
  clientName: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
  clientAddress: { fontSize: 13, color: '#64748b', marginTop: 4 },
  statusTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  statusTagText: { fontSize: 10, fontWeight: '900' },
  lineItemsContainer: { marginBottom: 30 },
  lineItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemInfo: { flex: 1 },
  itemDesc: { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  itemMeta: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  itemAmount: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  totalSection: { paddingTop: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  totalLabel: { fontSize: 11, fontWeight: '800', color: '#94a3b8' },
  totalValue: { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  grandTotalRow: { marginTop: 10, paddingTop: 20, borderTopWidth: 2, borderTopColor: '#0f172a' },
  grandTotalLabel: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
  grandTotalValue: { fontSize: 24, fontWeight: '900', color: '#0f172a' },
  actionSection: { marginTop: 30, marginBottom: 50 },
  sendButton: { backgroundColor: '#6366f1', borderRadius: 18, padding: 20, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  sendButtonText: { color: 'white', fontSize: 16, fontWeight: '800' },
  recordButton: { backgroundColor: 'white', borderRadius: 18, padding: 18, alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  recordButtonText: { color: '#64748b', fontSize: 14, fontWeight: '700' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
