import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput, Modal } from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { client } from '../../src/api/client';

interface Location {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  isActive: boolean;
  _count?: { users: number; jobs: number };
}

const EMPTY_FORM = { name: '', address: '', city: '', state: '', postalCode: '', country: '', phone: '' };

export default function LocationsScreen() {
  const insets = useSafeAreaInsets();
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchLocations(); }, []);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const res: any = await client.get('/locations');
      setLocations(res.data || []);
    } catch {
      Alert.alert('Error', 'Failed to load locations');
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (loc: Location) => {
    setEditing(loc);
    setForm({ name: loc.name, address: loc.address ?? '', city: loc.city ?? '', state: loc.state ?? '', postalCode: loc.postalCode ?? '', country: loc.country ?? '', phone: loc.phone ?? '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert('Error', 'Location name is required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await client.put(`/locations/${editing.id}`, form);
      } else {
        await client.post('/locations', form);
      }
      setShowModal(false);
      fetchLocations();
    } catch {
      Alert.alert('Error', 'Failed to save location');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (loc: Location) => {
    Alert.alert('Delete Location', `Delete "${loc.name}"? Jobs and users will be unassigned.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await client.delete(`/locations/${loc.id}`);
          fetchLocations();
        } catch {
          Alert.alert('Error', 'Failed to delete location');
        }
      }},
    ]);
  };

  const handleToggleActive = async (loc: Location) => {
    try {
      await client.put(`/locations/${loc.id}`, { isActive: !loc.isActive });
      fetchLocations();
    } catch {
      Alert.alert('Error', 'Failed to update location');
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0f0c29', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0c29' }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={{ padding: 24, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff' }}>Locations</Text>
              <Text style={{ fontSize: 14, color: 'rgba(199,210,254,0.8)', marginTop: 4 }}>Manage your branches and service areas</Text>
            </View>
            <TouchableOpacity onPress={openNew} style={{ backgroundColor: '#6366f1', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {locations.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center' }}>
              <Text style={{ color: '#94a3b8', fontSize: 14 }}>No locations yet. Add your first branch.</Text>
            </View>
          ) : (
            locations.map((loc) => (
              <View key={loc.id} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 20, opacity: loc.isActive ? 1 : 0.6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>{loc.name}</Text>
                      <View style={{ backgroundColor: loc.isActive ? '#d1fae5' : '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: loc.isActive ? '#065f46' : '#64748b' }}>
                          {loc.isActive ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>
                    {(loc.address || loc.city) && (
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        {[loc.address, loc.city, loc.state, loc.postalCode].filter(Boolean).join(', ')}
                      </Text>
                    )}
                    {loc.phone && <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{loc.phone}</Text>}
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                      <Text style={{ fontSize: 12, color: '#94a3b8' }}>{loc._count?.users ?? 0} staff</Text>
                      <Text style={{ fontSize: 12, color: '#94a3b8' }}>{loc._count?.jobs ?? 0} jobs</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <TouchableOpacity onPress={() => handleToggleActive(loc)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>{loc.isActive ? 'Deactivate' : 'Activate'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEdit(loc)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(loc)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#fee2e2', alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#ef4444' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add / Edit Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 24 + insets.bottom }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 20 }}>
              {editing ? 'Edit Location' : 'New Location'}
            </Text>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
              <View style={{ gap: 12 }}>
                {[
                  { key: 'name', label: 'Location Name *', placeholder: 'e.g. North Branch' },
                  { key: 'phone', label: 'Phone', placeholder: '+1 555 000 0000' },
                  { key: 'address', label: 'Street Address', placeholder: '123 Main St' },
                  { key: 'city', label: 'City', placeholder: 'Sydney' },
                  { key: 'state', label: 'State / Region', placeholder: 'NSW' },
                  { key: 'postalCode', label: 'Postal Code', placeholder: '2000' },
                  { key: 'country', label: 'Country', placeholder: 'Australia' },
                ].map(({ key, label, placeholder }) => (
                  <View key={key}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>{label}</Text>
                    <TextInput
                      value={(form as any)[key]}
                      onChangeText={(text) => setForm({ ...form, [key]: text })}
                      placeholder={placeholder}
                      placeholderTextColor="#94a3b8"
                      style={{ borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: '#1e293b' }}
                    />
                  </View>
                ))}
              </View>
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
              <TouchableOpacity onPress={() => setShowModal(false)} style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center' }}>
                <Text style={{ fontWeight: '600', color: '#475569' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSave} disabled={saving} style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6366f1', alignItems: 'center', opacity: saving ? 0.6 : 1 }}>
                <Text style={{ fontWeight: '600', color: '#fff' }}>{saving ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
