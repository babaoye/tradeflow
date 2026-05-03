import { View, Text, ScrollView, Switch, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { useAuthStore } from '../../src/store/authStore';
import { client } from '../../src/api/client';

export default function BookingConfigScreen() {
  const insets = useSafeAreaInsets();
  const { business } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [config, setConfig] = useState({
    enabled: true,
    requirePhone: true,
    leadTimeHours: 24,
    availabilityWindowDays: 30,
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await client.put('/business/booking-config', config);
      Alert.alert('Saved', 'Booking configuration updated');
    } catch {
      Alert.alert('Error', 'Failed to save booking configuration');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff' }}>Booking Widget</Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', marginTop: 4 }}>Configure your public booking page</Text>
          </View>

          {/* Toggles */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, gap: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>General Settings</Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>Enable Public Booking</Text>
                <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Allow customers to book from your website</Text>
              </View>
              <Switch
                value={config.enabled}
                onValueChange={(v) => setConfig({ ...config, enabled: v })}
                trackColor={{ false: '#e2e8f0', true: '#6366f1' }}
                thumbColor="#fff"
              />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>Require Phone Number</Text>
                <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Mandatory for SMS confirmation</Text>
              </View>
              <Switch
                value={config.requirePhone}
                onValueChange={(v) => setConfig({ ...config, requirePhone: v })}
                trackColor={{ false: '#e2e8f0', true: '#6366f1' }}
                thumbColor="#fff"
              />
            </View>
          </View>

          {/* Scheduling Rules */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, gap: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>Scheduling Rules</Text>

            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>Minimum Lead Time (Hours)</Text>
              <TextInput
                value={String(config.leadTimeHours)}
                onChangeText={(v) => setConfig({ ...config, leadTimeHours: parseInt(v) || 0 })}
                keyboardType="numeric"
                style={{ borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: '#1e293b' }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>Availability Window (Days)</Text>
              <TextInput
                value={String(config.availabilityWindowDays)}
                onChangeText={(v) => setConfig({ ...config, availabilityWindowDays: parseInt(v) || 0 })}
                keyboardType="numeric"
                style={{ borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: '#1e293b' }}
              />
            </View>
          </View>

          {/* Widget URL */}
          <View style={{ backgroundColor: '#6366f1', borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 8 }}>Your Widget URL</Text>
            <Text style={{ fontSize: 13, fontFamily: 'monospace', color: '#e0e7ff', backgroundColor: 'rgba(255,255,255,0.15)', padding: 12, borderRadius: 10 }}>
              tradeflow.pro/book/{business?.id?.slice(0, 8)}
            </Text>
          </View>

          <GradientButton title={isSaving ? 'Saving...' : 'Save Configuration'} onPress={handleSave} loading={isSaving} />
        </View>
      </ScrollView>
    </View>
  );
}
