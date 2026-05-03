import { useMemo } from 'react';
import { GoogleMap as GoogleMapComponent, Marker, useLoadScript } from '@react-google-maps/api';

interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  color?: string;
}

interface GoogleMapProps {
  markers?: MapMarker[];
  center?: { lat: number; lng: number };
  zoom?: number;
  className?: string;
}

const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 }; // San Francisco fallback

export function GoogleMap({ markers = [], center, zoom = 12, className }: GoogleMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: apiKey ?? '',
  });

  const mapCenter = useMemo(() => {
    if (center) return center;
    if (markers.length > 0) return { lat: markers[0].lat, lng: markers[0].lng };
    return DEFAULT_CENTER;
  }, [center, markers]);

  if (!apiKey) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 ${className ?? ''}`}>
        <div className="text-center p-4">
          <div className="text-4xl mb-2">🗺️</div>
          <p className="text-slate-500 text-sm">Google Maps integration</p>
          <p className="text-slate-400 text-xs mt-1">Requires Google Maps API key</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 ${className ?? ''}`}>
        <div className="text-center p-4">
          <div className="text-4xl mb-2">⚠️</div>
          <p className="text-slate-500 text-sm">Failed to load map</p>
          <p className="text-slate-400 text-xs mt-1">Check your API key and network connection</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 ${className ?? ''}`}>
        <div className="text-center p-4">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-slate-500 text-sm">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <GoogleMapComponent
      mapContainerClassName={className ?? 'w-full h-full'}
      center={mapCenter}
      zoom={zoom}
    >
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          position={{ lat: marker.lat, lng: marker.lng }}
          label={marker.label}
          options={
            marker.color
              ? {
                  icon: {
                    // SVG data URI for a colored circle marker
                    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
                      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${marker.color}" stroke="white" stroke-width="2"/></svg>`
                    )}`,
                  },
                }
              : undefined
          }
        />
      ))}
    </GoogleMapComponent>
  );
}
