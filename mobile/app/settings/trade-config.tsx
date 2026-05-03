import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { useAuthStore } from '../../src/store/authStore';
import { client } from '../../src/api/client';

import { Feather } from '@expo/vector-icons';

const TRADE_DISPLAY: Record<string, { label: string; icon: string }> = {
  plumber: { label: 'Plumber', icon: 'tool' },
  electrician: { label: 'Electrician', icon: 'zap' },
  hvac: { label: 'HVAC', icon: 'thermometer' },
  cleaner: { label: 'Cleaner', icon: 'star' },
  landscaper: { label: 'Landscaper', icon: 'sun' },
  handyman: { label: 'Handyman', icon: 'trello' },
  custom: { label: 'Custom Trade', icon: 'settings' },
};

export default function TradeConfigScreen() {
  const router = useRouter();
  const { business } = useAuthStore();

  const [tradeConfig, setTradeConfig] = useState({
    jobTypes: [] as string[],
    serviceCategories: [] as string[],
    checklistTemplates: [] as string[],
    invoiceLineItems: [] as Array<{ description: string; unit: string; defaultRate?: number }>,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [jobTypesInput, setJobTypesInput] = useState('');
  const [serviceCategoriesInput, setServiceCategoriesInput] = useState('');
  const [checklistTemplatesInput, setChecklistTemplatesInput] = useState('');

  useEffect(() => {
    async function loadConfig() {
      try {
        const response = await client.get('/business/trade-config');
        const config = response.data;
        setTradeConfig(config);
      } catch (error: any) {
        Alert.alert('Error', error?.message || 'Failed to load trade configuration');
      } finally {
        setIsLoading(false);
      }
    }
    loadConfig();
  }, []);

  const addTag = (input: string, setInput: (val: string) => void, array: string[], setArray: (val: string[]) => void) => {
    const trimmed = input.trim();
    if (!trimmed || array.includes(trimmed)) return;
    setArray([...array, trimmed]);
    setInput('');
  };

  const removeTag = (index: number, array: string[], setArray: (val: string[]) => void) => {
    setArray(array.filter((_, i) => i !== index));
  };

  const onSave = async () => {
    setIsSaving(true);
    try {
      await client.put('/business/trade-config', tradeConfig);
      Alert.alert('Success', 'Trade configuration saved successfully');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to save trade configuration');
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

  const tradeInfo = business?.tradeType ? TRADE_DISPLAY[business.tradeType] : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ padding: 24, gap: 20 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', fontFamily: 'System' }}>
              Trade Configuration
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', fontFamily: 'System', marginTop: 4 }}>
              Customize job types, services, checklists, and invoice items for your trade
            </Text>
          </View>

          {/* Trade Type Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Trade Type</Text>
            {tradeInfo ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#f8fafc', borderRadius: 12 }}>
                <Feather name={tradeInfo.icon as any} size={24} color="#6366f1" />
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>{tradeInfo.label}</Text>
                  <Text style={{ fontSize: 12, color: '#94a3b8' }}>Set at signup, not editable</Text>
                </View>
              </View>
            ) : (
              <Text style={{ fontSize: 14, color: '#64748b' }}>Trade type not set</Text>
            )}
          </View>

          {/* Job Types Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Job Types</Text>
            <FloatingInput
              label="Add Job Type"
              value={jobTypesInput}
              onChangeText={setJobTypesInput}
              placeholder="Type and press +"
              returnKeyType="plus"
              onSubmitEditing={() => addTag(jobTypesInput, setJobTypesInput, tradeConfig.jobTypes, setTradeConfig)}
            />
            <View style={{ height: 12 }} />
            {tradeConfig.jobTypes.length > 0 && (
              <View style={{ gap: 8 }}>
                {tradeConfig.jobTypes.map((tag, index) => (
                  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, backgroundColor: '#f8fafc', borderRadius: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b' }}>{tag}</Text>
                    <TouchableOpacity onPress={() => removeTag(index, tradeConfig.jobTypes, setTradeConfig)}>
                      <Text style={{ fontSize: 16, color: '#ef4444' }}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Service Categories Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Service Categories</Text>
            <FloatingInput
              label="Add Category"
              value={serviceCategoriesInput}
              onChangeText={setServiceCategoriesInput}
              placeholder="Type and press +"
              returnKeyType="plus"
              onSubmitEditing={() => addTag(serviceCategoriesInput, setServiceCategoriesInput, tradeConfig.serviceCategories, setTradeConfig)}
            />
            <View style={{ height: 12 }} />
            {tradeConfig.serviceCategories.length > 0 && (
              <View style={{ gap: 8 }}>
                {tradeConfig.serviceCategories.map((tag, index) => (
                  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, backgroundColor: '#f8fafc', borderRadius: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b' }}>{tag}</Text>
                    <TouchableOpacity onPress={() => removeTag(index, tradeConfig.serviceCategories, setTradeConfig)}>
                      <Text style={{ fontSize: 16, color: '#ef4444' }}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Checklist Templates Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Checklist Templates</Text>
            <FloatingInput
              label="Add Checklist Item"
              value={checklistTemplatesInput}
              onChangeText={setChecklistTemplatesInput}
              placeholder="Type and press +"
              returnKeyType="plus"
              onSubmitEditing={() => addTag(checklistTemplatesInput, setChecklistTemplatesInput, tradeConfig.checklistTemplates, setTradeConfig)}
            />
            <View style={{ height: 12 }} />
            {tradeConfig.checklistTemplates.length > 0 && (
              <View style={{ gap: 8 }}>
                {tradeConfig.checklistTemplates.map((tag, index) => (
                  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, backgroundColor: '#f8fafc', borderRadius: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b' }}>{tag}</Text>
                    <TouchableOpacity onPress={() => removeTag(index, tradeConfig.checklistTemplates, setTradeConfig)}>
                      <Text style={{ fontSize: 16, color: '#ef4444' }}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Invoice Line Items Card */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>Invoice Line Items</Text>
            {tradeConfig.invoiceLineItems.length === 0 ? (
              <View style={{ padding: 16, backgroundColor: '#f8fafc', borderRadius: 12, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: '#64748b' }}>No line items yet</Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {tradeConfig.invoiceLineItems.map((item, index) => (
                  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#f8fafc', borderRadius: 12 }}>
                    <FloatingInput
                      label=""
                      value={item.description}
                      onChangeText={(text) => {
                        const updated = [...tradeConfig.invoiceLineItems];
                        updated[index] = { ...item, description: text };
                        setTradeConfig({ ...tradeConfig, invoiceLineItems: updated });
                      }}
                      placeholder="Description"
                      style={{ flex: 2 }}
                    />
                    <FloatingInput
                      label=""
                      value={item.unit}
                      onChangeText={(text) => {
                        const updated = [...tradeConfig.invoiceLineItems];
                        updated[index] = { ...item, unit: text };
                        setTradeConfig({ ...tradeConfig, invoiceLineItems: updated });
                      }}
                      placeholder="unit"
                      style={{ flex: 1 }}
                    />
                    <FloatingInput
                      label=""
                      value={item.defaultRate?.toString() || ''}
                      onChangeText={(text) => {
                        const updated = [...tradeConfig.invoiceLineItems];
                        updated[index] = { ...item, defaultRate: text ? Number(text) : undefined };
                        setTradeConfig({ ...tradeConfig, invoiceLineItems: updated });
                      }}
                      placeholder="Rate"
                      keyboardType="numeric"
                      style={{ flex: 1 }}
                    />
                    <TouchableOpacity onPress={() => {
                      const updated = tradeConfig.invoiceLineItems.filter((_, i) => i !== index);
                      setTradeConfig({ ...tradeConfig, invoiceLineItems: updated });
                    }}>
                      <Text style={{ fontSize: 16, color: '#ef4444' }}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Save Button */}
          <GradientButton
            title={isSaving ? 'Saving...' : 'Save Trade Configuration'}
            onPress={onSave}
            loading={isSaving}
            style={{ marginTop: 8 }}
          />
        </View>
      </ScrollView>
    </View>
  );
}