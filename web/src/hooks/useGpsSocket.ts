import { useEffect, useRef, useState } from 'react';
import { io as socketIO, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TechnicianLiveLocation {
  userId: string;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
}

// Map of userId → latest location
export type TechnicianLocationMap = Record<string, TechnicianLiveLocation>;

// ─── Derive Socket.io server URL from VITE_API_URL ────────────────────────────

function getSocketUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';
  // Strip the /api/v1 suffix to get the base server URL
  return apiUrl.replace(/\/api\/v1\/?$/, '');
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * useGpsSocket — connects to the Socket.io server and listens for real-time
 * technician GPS location updates. Returns a map of userId → latest location.
 *
 * Only connects when the user is authenticated.
 * Cleans up the socket connection on unmount.
 */
export function useGpsSocket() {
  const { isAuthenticated } = useAuthStore();
  const socketRef = useRef<Socket | null>(null);
  const [technicians, setTechnicians] = useState<TechnicianLocationMap>({});

  useEffect(() => {
    if (!isAuthenticated) return;

    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const socketUrl = getSocketUrl();

    const socket = socketIO(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[GPS Socket] Connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.warn('[GPS Socket] Connection error:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('[GPS Socket] Disconnected:', reason);
    });

    // Real-time GPS location update from a technician
    socket.on('gps:location', (data: TechnicianLiveLocation) => {
      setTechnicians((prev) => ({
        ...prev,
        [data.userId]: data,
      }));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated]);

  return { technicians };
}
