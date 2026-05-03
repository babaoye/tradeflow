import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { useAuthStore } from '../../src/store/authStore';
import { client } from '../../src/api/client';

const TRADE_LABELS: Record<string, string> = {
  plumber: 'Plumber',
  electrician: 'Electrician',
  hvac: 'HVAC Technician',
  cleaner: 'Cleaner',
  landscaper: 'Landscaper',
  handyman: 'Handyman',
  custom: 'Custom Trade',
};

export default function ProfileScreen() {
  const router = useRouter();
  const { business, refreshAuth } = useAuthStore();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    taxNumber: '',
    paymentTerms: 'Net 14',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setFormData({
        name: business.name || '',
        email: business.email || '',
        phone: business.phone || '',
        address: business.address || '',
        city: business.city || '',
        state: business.state || '',
        postalCode: business.postalCode || '',
        country: business.country || '',
        taxNumber: business.taxNumber || '',
        paymentTerms: business.paymentTerms || 'Net 14',
      });
    }
    setIsLoading(false);
  }, [business]);

  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const onSave = async () => {
    setIsSaving(true);
    try {
      await client.put('/business/profile', formData);
      await refreshAuth();
      Alert.alert('Success', 'Business profile updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to save business profile');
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
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', fontFamily: 'System' }}>
              Business Profile
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', fontFamily: 'System', marginTop: 4 }}>
              Manage your business information and contact details
            </Text>
          </View>

          {/* Business Info Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Basic Information</Text>

            <FloatingInput
              label="Business Name"
              value={formData.name}
              onChangeText={(text) => handleChange('name', text)}
              placeholder="e.g. John's Plumbing"
              autoCapitalize="words"
            />

            <View style={{ height: 16 }} />

            <FloatingInput
              label="Email Address"
              value={formData.email}
              onChangeText={(text) => handleChange('email', text)}
              placeholder="e.g. john@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <View style={{ height: 16 }} />

            <FloatingInput
              label="Phone Number"
              value={formData.phone}
              onChangeText={(text) => handleChange('phone', text)}
              placeholder="e.g. +1 (555) 123-4567"
              keyboardType="phone-pad"
            />

            <View style={{ height: 16 }} />

            <View style={{ backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>Trade Type</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>
                {TRADE_LABELS[business?.tradeType || 'custom'] || 'Custom Trade'}
              </Text>
              <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Set at signup, not editable</Text>
            </View>
          </View>

          {/* Address Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Address</Text>

            <FloatingInput
              label="Street Address"
              value={formData.address}
              onChangeText={(text) => handleChange('address', text)}
              placeholder="e.g. 123 Main Street"
            />

            <View style={{ height: 12 }} />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <FloatingInput
                  label="City"
                  value={formData.city}
                  onChangeText={(text) => handleChange('city', text)}
                  placeholder="e.g. Sydney"
                />
              </View>
              <View style={{ flex: 1 }}>
                <FloatingInput
                  label="State"
                  value={formData.state}
                  onChangeText={(text) => handleChange('state', text)}
                  placeholder="e.g. NSW"
                />
              </View>
            </View>

            <View style={{ height: 12 }} />

            <FloatingInput
              label="ZIP/Postal Code"
              value={formData.postalCode}
              onChangeText={(text) => handleChange('postalCode', text)}
              placeholder="e.g. 2000"
              keyboardType="numeric"
            />

            <View style={{ height: 12 }} />

            <FloatingInput
              label="Country"
              value={formData.country}
              onChangeText={(text) => handleChange('country', text)}
              placeholder="e.g. Australia"
            />
          </View>

          {/* Additional Info Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Additional Information</Text>

            <FloatingInput
              label="Tax Number (ABN/ACN)"
              value={formData.taxNumber}
              onChangeText={(text) => handleChange('taxNumber', text)}
              placeholder="e.g. 12 345 678 901"
            />

            <View style={{ height: 12 }} />

            <View style={{ backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>Payment Terms</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['Net 7', 'Net 14', 'Net 30', 'Due on receipt'].map((term) => (
                  <TouchableOpacity
                    key={term}
                    onPress={() => handleChange('paymentTerms', term)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      backgroundColor: formData.paymentTerms === term ? '#6366f1' : '#fff',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: formData.paymentTerms === term ? '#fff' : '#64748b' }}>
                      {term}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Save Button */}
          <GradientButton
            title={isSaving ? 'Saving...' : 'Save Business Profile'}
            onPress={onSave}
            loading={isSaving}
            style={{ marginTop: 8 }}
          />
        </View>
      </ScrollView>
    </View>
  );
}