import { useState, useEffect } from 'react';
import axios from 'axios';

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

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchLocations(); }, []);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/v1/locations');
      setLocations(res.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (loc: Location) => {
    setEditing(loc);
    setForm({
      name: loc.name,
      address: loc.address ?? '',
      city: loc.city ?? '',
      state: loc.state ?? '',
      postalCode: loc.postalCode ?? '',
      country: loc.country ?? '',
      phone: loc.phone ?? '',
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`/api/v1/locations/${editing.id}`, form);
      } else {
        await axios.post('/api/v1/locations', form);
      }
      setShowForm(false);
      fetchLocations();
    } catch (e) {
      alert('Failed to save location');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this location? Jobs and users will be unassigned.')) return;
    try {
      await axios.delete(`/api/v1/locations/${id}`);
      fetchLocations();
    } catch {
      alert('Failed to delete location');
    }
  };

  const handleToggleActive = async (loc: Location) => {
    try {
      await axios.put(`/api/v1/locations/${loc.id}`, { isActive: !loc.isActive });
      fetchLocations();
    } catch {
      alert('Failed to update location');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Locations</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your business branches and service areas</p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
        >
          + Add Location
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
          <h2 className="font-bold text-slate-800">{editing ? 'Edit Location' : 'New Location'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'name', label: 'Location Name *', placeholder: 'e.g. North Branch' },
              { key: 'phone', label: 'Phone', placeholder: '+1 555 000 0000' },
              { key: 'address', label: 'Street Address', placeholder: '123 Main St' },
              { key: 'city', label: 'City', placeholder: 'Sydney' },
              { key: 'state', label: 'State / Region', placeholder: 'NSW' },
              { key: 'postalCode', label: 'Postal Code', placeholder: '2000' },
              { key: 'country', label: 'Country', placeholder: 'Australia' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</label>
                <input
                  value={(form as any)[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-indigo-400 outline-none text-sm"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving || !form.name.trim()} className="px-6 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </div>
      )}

      {/* Location list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : locations.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-slate-100">
          <p className="text-slate-400 text-sm">No locations yet. Add your first branch to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {locations.map((loc) => (
            <div key={loc.id} className={`bg-white rounded-2xl p-5 shadow-sm border transition ${loc.isActive ? 'border-slate-100' : 'border-slate-200 opacity-60'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-slate-800">{loc.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${loc.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {loc.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {(loc.address || loc.city) && (
                    <p className="text-sm text-slate-500">
                      {[loc.address, loc.city, loc.state, loc.postalCode, loc.country].filter(Boolean).join(', ')}
                    </p>
                  )}
                  {loc.phone && <p className="text-sm text-slate-400 mt-0.5">{loc.phone}</p>}
                  <div className="flex gap-4 mt-2">
                    <span className="text-xs text-slate-400">{loc._count?.users ?? 0} staff</span>
                    <span className="text-xs text-slate-400">{loc._count?.jobs ?? 0} jobs</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleToggleActive(loc)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                  >
                    {loc.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => openEdit(loc)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(loc.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-100 text-xs font-semibold text-red-500 hover:bg-red-50 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
