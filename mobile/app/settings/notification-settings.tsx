import { View, Text, ScrollView, Switch, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { client } from '../../src/api/client';

const DEFAULT_SETTINGS = {
  email: { newJobAssigned: true, quoteAccepted: true, paymentReceived: true },
  sms: { jobReminder: true, technicianArrival: true, paymentRequest: true },
  push: { newChat: true, statusUpdates: true, mention: true },
};

type Settings = typeof DEFAULT_SETTINGS;

function ToggleRow({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>{label}</Text>
        <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{desc}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#e2e8f0', true: '#6366f1' }} thumbColor="#fff" />
    </View>
  );
}

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    client.get('/notifications/settings')
      .then((res: any) => setSettings(res.data || DEFAULT_SETTINGS))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const set = (section: keyof Settings, key: string, value: boolean) => {
    setSettings((prev) => ({ ...prev, [section]: { ...prev[section], [key]: value } }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await client.put('/notifications/settings', settings);
      Alert.alert('Saved', 'Notification preferences updated');
    } catch {
      Alert.alert('Error', 'Failed to save notification settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0f0c29', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff' }}>Notifications</Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', marginTop: 4 }}>Control how and when you get notified</Text>
          </View>

          {/* Email */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>📧 Email</Text>
            <ToggleRow label="New Job Assigned" desc="Email when a job is assigned to your team" value={settings.email.newJobAssigned} onChange={(v) => set('email', 'newJobAssigned', v)} />
            <ToggleRow label="Quote Accepted" desc="Email when a customer accepts a quote" value={settings.email.quoteAccepted} onChange={(v) => set('email', 'quoteAccepted', v)} />
            <ToggleRow label="Payment Received" desc="Email on Stripe payment settlement" value={settings.email.paymentReceived} onChange={(v) => set('email', 'paymentReceived', v)} />
          </View>

          {/* SMS */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>💬 SMS</Text>
            <ToggleRow label="Job Reminders" desc="SMS to customers 24h before service" value={settings.sms.jobReminder} onChange={(v) => set('sms', 'jobReminder', v)} />
            <ToggleRow label="Technician En-Route" desc="Notify customer when tech starts travel" value={settings.sms.technicianArrival} onChange={(v) => set('sms', 'technicianArrival', v)} />
            <ToggleRow label="Payment Requests" desc="SMS payment link to customer" value={settings.sms.paymentRequest} onChange={(v) => set('sms', 'paymentRequest', v)} />
          </View>

          {/* Push */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>🔔 Push</Text>
            <ToggleRow label="New Messages" desc="Push alert for new customer messages" value={settings.push.newChat} onChange={(v) => set('push', 'newChat', v)} />
            <ToggleRow label="Job Status Updates" desc="Real-time job progress notifications" value={settings.push.statusUpdates} onChange={(v) => set('push', 'statusUpdates', v)} />
            <ToggleRow label="Mentions" desc="When someone mentions you in a note" value={settings.push.mention} onChange={(v) => set('push', 'mention', v)} />
          </View>

          <GradientButton title={isSaving ? 'Saving...' : 'Save Preferences'} onPress={handleSave} loading={isSaving} />
        </View>
      </ScrollView>
    </View>
  );
}
