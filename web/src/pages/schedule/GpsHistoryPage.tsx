import { useState, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { gpsApi, TechnicianLocation, GpsHistoryParams } from '../../api/gps';
import { GoogleMap } from '../../components/ui/GoogleMap';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../hooks/useToast';

// ─── Types ────────────────────────────────────────────────────────────────────

interface GpsHistoryEntry {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
}

// ─── Haversine distance (km) between two lat/lng points ──────────────────────

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function totalDistanceKm(entries: GpsHistoryEntry[]): number {
  let total = 0;
  for (let i = 1; i < entries.length; i++) {
    total += haversineKm(
      entries[i - 1].latitude,
      entries[i - 1].longitude,
      entries[i].latitude,
      entries[i].longitude
    );
  }
  return total;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function technicianName(t: TechnicianLocation): string {
  const { first_name, last_name } = t.user;
  if (first_name || last_name) return `${first_name ?? ''} ${last_name ?? ''}`.trim();
  return t.user.id;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GpsHistoryPage() {
  const { showToast } = useToast();

  const [technicians, setTechnicians] = useState<TechnicianLocation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const [history, setHistory] = useState<GpsHistoryEntry[]>([]);
  const [isLoadingTechs, setIsLoadingTechs] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Load technician list on mount
  useEffect(() => {
    (async () => {
      setIsLoadingTechs(true);
      try {
        const res = await gpsApi.getTechnicians();
        const techs = res.data ?? [];
        setTechnicians(techs);
        if (techs.length > 0) {
          setSelectedUserId(techs[0].user.id);
        }
      } catch (err: any) {
        showToast(err?.message || 'Failed to load technicians', 'error');
      } finally {
        setIsLoadingTechs(false);
      }
    })();
  }, []);

  // Fetch history whenever technician or date changes
  useEffect(() => {
    if (!selectedUserId) return;
    fetchHistory();
  }, [selectedUserId, selectedDate]);

  const fetchHistory = async () => {
    if (!selectedUserId) return;
    setIsLoadingHistory(true);
    try {
      const params: GpsHistoryParams = { date: selectedDate, limit: 500 };
      const res = await gpsApi.getHistory(selectedUserId, params);
      const entries = (res.data as any) ?? [];
      setHistory(Array.isArray(entries) ? entries : []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load GPS history', 'error');
      setHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // ── Derived summary ────────────────────────────────────────────────────────

  const totalLocations = history.length;
  const firstEntry = history[0];
  const lastEntry = history[history.length - 1];
  const distanceKm = totalDistanceKm(history);

  // ── Map markers ───────────────────────────────────────────────────────────

  const markers = history.map((entry, idx) => ({
    id: entry.id,
    lat: entry.latitude,
    lng: entry.longitude,
    label: idx === 0 ? 'S' : idx === history.length - 1 ? 'E' : undefined,
    color:
      idx === 0
        ? '#22c55e'
        : idx === history.length - 1
        ? '#ef4444'
        : '#6366f1',
  }));

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">GPS Check-in History</h1>
        <p className="text-slate-500 text-sm mt-1">
          View location history for a technician on a specific day
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          {/* Technician selector */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Technician
            </label>
            {isLoadingTechs ? (
              <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
            ) : (
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {technicians.length === 0 && (
                  <option value="">No technicians found</option>
                )}
                {technicians.map((t) => (
                  <option key={t.user.id} value={t.user.id}>
                    {technicianName(t)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Date picker */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              max={todayIso()}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Refresh button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchHistory}
            loading={isLoadingHistory}
            disabled={!selectedUserId}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Loading state */}
      {isLoadingHistory && (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="ml-3 text-slate-500">Loading history...</span>
        </div>
      )}

      {/* Empty state */}
      {!isLoadingHistory && history.length === 0 && selectedUserId && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center">
          <div className="flex justify-center mb-4">
            <MapPin className="h-10 w-10 text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium">No GPS data for this day</p>
          <p className="text-slate-400 text-sm mt-1">
            No location records were found for the selected technician and date.
          </p>
        </div>
      )}

      {/* Results */}
      {!isLoadingHistory && history.length > 0 && (
        <>
          {/* Summary card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Summary</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-indigo-50 rounded-xl p-4">
                <div className="text-2xl font-bold text-indigo-600">{totalLocations}</div>
                <div className="text-sm text-slate-500 mt-1">Locations Recorded</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-4">
                <div className="text-sm font-semibold text-emerald-700">
                  {firstEntry ? formatTime(firstEntry.recorded_at) : '—'}
                  {lastEntry && firstEntry && firstEntry.id !== lastEntry.id
                    ? ` → ${formatTime(lastEntry.recorded_at)}`
                    : ''}
                </div>
                <div className="text-sm text-slate-500 mt-1">Time Range</div>
              </div>
              <div className="bg-violet-50 rounded-xl p-4">
                <div className="text-2xl font-bold text-violet-600">
                  {distanceKm.toFixed(2)} km
                </div>
                <div className="text-sm text-slate-500 mt-1">Distance Covered</div>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">Route Map</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Green = start &nbsp;·&nbsp; Red = end &nbsp;·&nbsp; Purple = intermediate
              </p>
            </div>
            <div className="h-80">
              <GoogleMap markers={markers} className="w-full h-full" />
            </div>
          </div>

          {/* Location entries table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">Location Entries</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="px-6 py-3 font-semibold text-slate-600">#</th>
                    <th className="px-6 py-3 font-semibold text-slate-600">Time</th>
                    <th className="px-6 py-3 font-semibold text-slate-600">Latitude</th>
                    <th className="px-6 py-3 font-semibold text-slate-600">Longitude</th>
                    <th className="px-6 py-3 font-semibold text-slate-600">Accuracy (m)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((entry, idx) => (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3 text-slate-400">{idx + 1}</td>
                      <td className="px-6 py-3 text-slate-700 font-medium">
                        {formatTime(entry.recorded_at)}
                      </td>
                      <td className="px-6 py-3 text-slate-600 font-mono">
                        {entry.latitude.toFixed(6)}
                      </td>
                      <td className="px-6 py-3 text-slate-600 font-mono">
                        {entry.longitude.toFixed(6)}
                      </td>
                      <td className="px-6 py-3 text-slate-500">
                        {entry.accuracy != null ? entry.accuracy.toFixed(1) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
