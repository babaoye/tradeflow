import { z } from 'zod';

// ─── Post Location ────────────────────────────────────────────────────────────

export const postLocationSchema = z.object({
  latitude: z
    .number({ required_error: 'Latitude is required' })
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number({ required_error: 'Longitude is required' })
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  accuracy: z
    .number()
    .positive('Accuracy must be a positive number')
    .optional(),
  recorded_at: z
    .string()
    .datetime({ message: 'recorded_at must be a valid ISO 8601 datetime' })
    .optional(),
});

export type PostLocationInput = z.infer<typeof postLocationSchema>;

// ─── Live Technician Locations ────────────────────────────────────────────────

export interface TechnicianUserInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

export interface TechnicianLocationInfo {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
}

export interface LiveTechnicianLocation {
  user: TechnicianUserInfo;
  location: TechnicianLocationInfo | null;
}

// ─── GPS History Query ────────────────────────────────────────────────────────

export const gpsHistoryQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be in YYYY-MM-DD format')
    .optional(),
  from: z
    .string()
    .datetime({ message: 'from must be a valid ISO 8601 datetime' })
    .optional(),
  to: z
    .string()
    .datetime({ message: 'to must be a valid ISO 8601 datetime' })
    .optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? parseInt(val, 10) : 500))
    .pipe(
      z
        .number()
        .int()
        .min(1, 'limit must be at least 1')
        .max(1000, 'limit must not exceed 1000')
    ),
  offset: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? parseInt(val, 10) : 0))
    .pipe(z.number().int().min(0, 'offset must be non-negative')),
});

export type GpsHistoryQuery = z.infer<typeof gpsHistoryQuerySchema>;

// ─── Optimize Route ───────────────────────────────────────────────────────────

const coordinateSchema = z.object({
  lat: z
    .number({ required_error: 'lat is required' })
    .min(-90, 'lat must be between -90 and 90')
    .max(90, 'lat must be between -90 and 90'),
  lng: z
    .number({ required_error: 'lng is required' })
    .min(-180, 'lng must be between -180 and 180')
    .max(180, 'lng must be between -180 and 180'),
});

const waypointSchema = coordinateSchema.extend({
  jobId: z.string().optional(),
  label: z.string().optional(),
});

export const optimizeRouteSchema = z.object({
  origin: coordinateSchema,
  destination: coordinateSchema,
  waypoints: z.array(waypointSchema).optional().default([]),
});

export type OptimizeRouteInput = z.infer<typeof optimizeRouteSchema>;

// ─── Notify ETA ───────────────────────────────────────────────────────────────

export const notifyEtaSchema = z.object({
  jobId: z.string().uuid({ message: 'jobId must be a valid UUID' }),
  technicianLat: z
    .number({ required_error: 'technicianLat is required' })
    .min(-90, 'technicianLat must be between -90 and 90')
    .max(90, 'technicianLat must be between -90 and 90'),
  technicianLng: z
    .number({ required_error: 'technicianLng is required' })
    .min(-180, 'technicianLng must be between -180 and 180')
    .max(180, 'technicianLng must be between -180 and 180'),
});

export type NotifyEtaInput = z.infer<typeof notifyEtaSchema>;
