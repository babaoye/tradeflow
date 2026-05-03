import { useState } from 'react';
import { Calendar } from './Calendar';
import { Button } from '../ui/Button';
import { GoogleMap } from '../ui/GoogleMap';

interface DispatchBoardProps {
  events: Array<{
    id: string;
    title: string;
    start: Date;
    end: Date;
    customerName?: string;
    status: string;
    technicianName?: string;
    address?: string;
  }>;
  technicians: Array<{
    id: string;
    name: string;
    avatarUrl?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

export function DispatchBoard({ events, technicians }: DispatchBoardProps) {
  const [selectedTechnician, setSelectedTechnician] = useState<string | null>(null);

  const filteredEvents = selectedTechnician
    ? events.filter((e) => e.technicianName === technicians.find((t) => t.id === selectedTechnician)?.name)
    : events;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Timeline View */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">Timeline</h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedTechnician(null)}>
              All Technicians
            </Button>
            {technicians.map((tech) => (
              <Button
                key={tech.id}
                variant={selectedTechnician === tech.id ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setSelectedTechnician(tech.id)}
              >
                {tech.name}
              </Button>
            ))}
          </div>
        </div>
        <Calendar events={filteredEvents.map((e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) }))} />
      </div>

      {/* Map & Live Locations */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-800">Live Locations</h2>
          </div>
          <div className="p-4 space-y-3">
            {technicians.map((tech) => (
              <div key={tech.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold">
                  {tech.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{tech.name}</div>
                  <div className="text-xs text-slate-500">
                    {tech.latitude && tech.longitude
                      ? `${tech.latitude.toFixed(4)}, ${tech.longitude.toFixed(4)}`
                      : 'No location'}
                  </div>
                </div>
                <div className={`w-3 h-3 rounded-full ${tech.latitude ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-800">Map View</h2>
          </div>
          <div className="h-64">
            <GoogleMap
              className="w-full h-full"
              markers={technicians
                .filter((t) => t.latitude != null && t.longitude != null)
                .map((t) => ({
                  id: t.id,
                  lat: t.latitude!,
                  lng: t.longitude!,
                  label: t.name.charAt(0),
                }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}