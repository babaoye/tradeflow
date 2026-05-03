import { useEffect, useRef, useState, useCallback } from 'react';
import * as Location from 'expo-location';
import { io as socketIO, Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import { postLocation } from '../api/gps';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CurrentLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
}

export interface GeofenceArrivalPayload {
  jobId: string;
  jobTitle: string;
}

// ─── Derive Socket.io server URL from EXPO_PUBLIC_API_URL ─────────────────────

function getSocketUrl(): string {
  const apiUrl =
    process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
  // Strip the /api/v1 suffix to get the base server URL
  return apiUrl.replace(/\/api\/v1\/?$/, '');
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

const GPS_INTERVAL_MS = 10_000; // 10 seconds

/**
 * useGpsTracking — React Native hook that:
 *  - Requests location permissions
 *  - Connects to the Socket.io server using the stored access token
 *  - Emits `gps:update` every 10 seconds when tracking is active
 *  - Also POSTs each location to the REST API for persistence
 *  - Listens for `geofence:arrived` events and calls `onGeofenceArrival`
 *  - Cleans up interval and socket on unmount
 *
 * @param initialTracking    - whether to start tracking immediately (default: false)
 * @param onGeofenceArrival  - optional callback invoked when a geofence arrival is detected
 */
export function useGpsTracking(
  initialTracking = false,
  onGeofenceArrival?: (payload: GeofenceArrivalPayload) => void
) {
  const [isTracking, setIsTracking] = useState(initialTracking);
  const [currentLocation, setCurrentLocation] = useState<CurrentLocation | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep a stable ref to the callback so the socket listener doesn't need to
  // be re-registered every time the parent re-renders with a new function ref.
  const onGeofenceArrivalRef = useRef(onGeofenceArrival);
  useEffect(() => {
    onGeofenceArrivalRef.current = onGeofenceArrival;
  }, [onGeofenceArrival]);

  // ── Request location permission on mount ──────────────────────────────────
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionGranted(status === 'granted');
    })();
  }, []);

  // ── Connect / disconnect socket based on tracking state ───────────────────
  useEffect(() => {
    if (!isTracking) {
      // Disconnect socket and clear interval when not tracking
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    if (!permissionGranted) {
      console.warn('[GPS Tracking] Location permission not granted');
      setIsTracking(false);
      return;
    }

    let active = true;

    const connect = async () => {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token || !active) return;

      const socketUrl = getSocketUrl();

      const socket = socketIO(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        console.log('[GPS Tracking] Socket connected:', socket.id);
      });

      socket.on('connect_error', (err) => {
        console.warn('[GPS Tracking] Socket connection error:', err.message);
      });

      socket.on('disconnect', (reason) => {
        console.log('[GPS Tracking] Socket disconnected:', reason);
      });

      // Listen for geofence arrival events from the server
      socket.on('geofence:arrived', (data: { jobId: string; jobTitle: string }) => {
        if (onGeofenceArrivalRef.current) {
          onGeofenceArrivalRef.current({ jobId: data.jobId, jobTitle: data.jobTitle });
        }
      });

      // Start emitting location every 10 seconds
      const emitLocation = async () => {
        if (!active) return;
        try {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          const locationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy ?? undefined,
            recorded_at: new Date(position.timestamp).toISOString(),
          };

          setCurrentLocation({
            latitude: locationData.latitude,
            longitude: locationData.longitude,
            accuracy: locationData.accuracy ?? null,
            recorded_at: locationData.recorded_at,
          });

          // Emit via Socket.io for real-time broadcast
          if (socket.connected) {
            socket.emit('gps:update', locationData);
          }

          // Also persist via REST API
          postLocation(locationData).catch((err) => {
            console.warn('[GPS Tracking] REST persist failed:', err?.message);
          });
        } catch (err) {
          console.warn('[GPS Tracking] Failed to get location:', err);
        }
      };

      // Emit immediately on connect, then every 10 seconds
      socket.on('connect', () => {
        emitLocation();
      });

      intervalRef.current = setInterval(emitLocation, GPS_INTERVAL_MS);
    };

    connect();

    return () => {
      active = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isTracking, permissionGranted]);

  // ── Public controls ───────────────────────────────────────────────────────

  const startTracking = useCallback(() => {
    setIsTracking(true);
  }, []);

  const stopTracking = useCallback(() => {
    setIsTracking(false);
  }, []);

  return {
    isTracking,
    startTracking,
    stopTracking,
    currentLocation,
    permissionGranted,
  };
}
