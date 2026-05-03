import axios from 'axios';
import nodemailer from 'nodemailer';
import twilio from 'twilio';
import { prisma } from '../../config/database';
import { PostLocationInput, LiveTechnicianLocation, GpsHistoryQuery, OptimizeRouteInput, NotifyEtaInput } from './gps.schema';
import { HttpError } from '../../middleware/errorHandler';
import { env } from '../../config/env';

// ─── GPS Service ──────────────────────────────────────────────────────────────

export async function saveLocation(
  userId: string,
  businessId: string,
  input: PostLocationInput
) {
  const { latitude, longitude, accuracy, recorded_at } = input;

  const location = await prisma.gpsLocation.create({
    data: {
      userId,
      businessId,
      latitude,
      longitude,
      accuracy: accuracy ?? null,
      recordedAt: recorded_at ? new Date(recorded_at) : new Date(),
    },
  });

  return location;
}

/**
 * Returns the most recent GPS location (within the last 5 minutes) for each
 * active technician in the given business. Technicians with no recent location
 * are included with `location: null`.
 */
export async function getLiveTechnicianLocations(
  businessId: string
): Promise<LiveTechnicianLocation[]> {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  // Fetch all active technicians in the business
  const technicians = await prisma.user.findMany({
    where: {
      businessId,
      role: 'technician',
      isActive: true,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
    },
  });

  // For each technician, fetch their most recent location within the last 5 minutes
  const results: LiveTechnicianLocation[] = await Promise.all(
    technicians.map(async (tech) => {
      const latestLocation = await prisma.gpsLocation.findFirst({
        where: {
          userId: tech.id,
          businessId,
          recordedAt: { gte: fiveMinutesAgo },
        },
        orderBy: { recordedAt: 'desc' },
      });

      return {
        user: {
          id: tech.id,
          first_name: tech.firstName,
          last_name: tech.lastName,
          avatar_url: tech.avatarUrl,
        },
        location: latestLocation
          ? {
              id: latestLocation.id,
              latitude: Number(latestLocation.latitude),
              longitude: Number(latestLocation.longitude),
              accuracy: latestLocation.accuracy != null ? Number(latestLocation.accuracy) : null,
              recorded_at: latestLocation.recordedAt.toISOString(),
            }
          : null,
      };
    })
  );

  return results;
}

/**
 * Returns paginated GPS location history for a specific technician,
 * scoped to the requester's business (multi-tenancy enforcement).
 */
export async function getGpsHistory(
  businessId: string,
  userId: string,
  options: GpsHistoryQuery
) {
  // Verify the target user belongs to the same business
  const targetUser = await prisma.user.findFirst({
    where: { id: userId, businessId },
    select: { id: true, firstName: true, lastName: true, avatarUrl: true },
  });

  if (!targetUser) {
    throw new HttpError('Technician not found in your business', 404);
  }

  // Determine date range
  let from: Date;
  let to: Date;

  if (options.date) {
    // Specific day: 00:00:00 to 23:59:59 UTC
    from = new Date(`${options.date}T00:00:00.000Z`);
    to = new Date(`${options.date}T23:59:59.999Z`);
  } else if (options.from || options.to) {
    from = options.from ? new Date(options.from) : new Date(0);
    to = options.to ? new Date(options.to) : new Date();
  } else {
    // Default: today
    const today = new Date().toISOString().slice(0, 10);
    from = new Date(`${today}T00:00:00.000Z`);
    to = new Date(`${today}T23:59:59.999Z`);
  }

  const { limit, offset } = options;

  const [locations, total] = await Promise.all([
    prisma.gpsLocation.findMany({
      where: {
        userId,
        businessId,
        recordedAt: { gte: from, lte: to },
      },
      orderBy: { recordedAt: 'asc' },
      take: limit,
      skip: offset,
    }),
    prisma.gpsLocation.count({
      where: {
        userId,
        businessId,
        recordedAt: { gte: from, lte: to },
      },
    }),
  ]);

  return {
    user: {
      id: targetUser.id,
      first_name: targetUser.firstName,
      last_name: targetUser.lastName,
      avatar_url: targetUser.avatarUrl,
    },
    locations: locations.map((loc) => ({
      id: loc.id,
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      accuracy: loc.accuracy != null ? Number(loc.accuracy) : null,
      recorded_at: loc.recordedAt.toISOString(),
    })),
    pagination: {
      total,
      limit,
      offset,
    },
  };
}

// ─── Route Optimization ───────────────────────────────────────────────────────

interface RouteLeg {
  distance: number;       // meters
  duration: number;       // seconds
  start_address: string;
  end_address: string;
}

export interface OptimizeRouteResult {
  optimized_waypoint_order: number[];
  legs: RouteLeg[];
  total_distance_meters: number;
  total_duration_seconds: number;
  polyline: string;
}

export async function optimizeRoute(input: OptimizeRouteInput): Promise<OptimizeRouteResult> {
  if (!env.GOOGLE_MAPS_API_KEY) {
    throw new HttpError('Google Maps API key is not configured', 503);
  }

  const { origin, destination, waypoints } = input;

  const params: Record<string, string> = {
    origin: `${origin.lat},${origin.lng}`,
    destination: `${destination.lat},${destination.lng}`,
    key: env.GOOGLE_MAPS_API_KEY,
  };

  if (waypoints && waypoints.length > 0) {
    const waypointStr = waypoints.map((wp) => `${wp.lat},${wp.lng}`).join('|');
    params.waypoints = `optimize:true|${waypointStr}`;
  }

  const response = await axios.get<GoogleDirectionsResponse>(
    'https://maps.googleapis.com/maps/api/directions/json',
    { params }
  );

  const data = response.data;

  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new HttpError(
      `Google Maps API error: ${data.error_message ?? data.status}`,
      502
    );
  }

  if (data.status === 'ZERO_RESULTS' || !data.routes || data.routes.length === 0) {
    return {
      optimized_waypoint_order: [],
      legs: [],
      total_distance_meters: 0,
      total_duration_seconds: 0,
      polyline: '',
    };
  }

  const route = data.routes[0];

  const legs: RouteLeg[] = route.legs.map((leg) => ({
    distance: leg.distance.value,
    duration: leg.duration.value,
    start_address: leg.start_address,
    end_address: leg.end_address,
  }));

  const total_distance_meters = legs.reduce((sum, leg) => sum + leg.distance, 0);
  const total_duration_seconds = legs.reduce((sum, leg) => sum + leg.duration, 0);

  return {
    optimized_waypoint_order: route.waypoint_order ?? [],
    legs,
    total_distance_meters,
    total_duration_seconds,
    polyline: route.overview_polyline.points,
  };
}

// ─── Google Maps API types ────────────────────────────────────────────────────

interface GoogleDirectionsResponse {
  status: string;
  error_message?: string;
  routes: Array<{
    waypoint_order: number[];
    overview_polyline: { points: string };
    legs: Array<{
      distance: { value: number; text: string };
      duration: { value: number; text: string };
      start_address: string;
      end_address: string;
    }>;
  }>;
}

// ─── ETA Calculation & Customer Notification ──────────────────────────────────

export interface NotifyEtaResult {
  eta_minutes: number;
  notifications: {
    sms: 'sent' | 'skipped' | 'failed';
    email: 'sent' | 'skipped' | 'failed';
  };
}

export async function calculateEtaAndNotify(
  businessId: string,
  input: NotifyEtaInput
): Promise<NotifyEtaResult> {
  if (!env.GOOGLE_MAPS_API_KEY) {
    throw new HttpError('Google Maps API key is not configured', 503);
  }

  const { jobId, technicianLat, technicianLng } = input;

  // Fetch the job with its customer, scoped to the requester's business
  const job = await prisma.job.findFirst({
    where: { id: jobId, businessId },
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  if (!job) {
    throw new HttpError('Job not found', 404);
  }

  if (!job.customer) {
    throw new HttpError('Job has no associated customer', 422);
  }

  if (job.latitude == null || job.longitude == null) {
    throw new HttpError('Job has no job site coordinates', 422);
  }

  const jobLat = Number(job.latitude);
  const jobLng = Number(job.longitude);

  // Call Google Maps Directions API to get ETA
  const response = await axios.get<GoogleDirectionsResponse>(
    'https://maps.googleapis.com/maps/api/directions/json',
    {
      params: {
        origin: `${technicianLat},${technicianLng}`,
        destination: `${jobLat},${jobLng}`,
        key: env.GOOGLE_MAPS_API_KEY,
      },
    }
  );

  const data = response.data;

  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new HttpError(
      `Google Maps API error: ${data.error_message ?? data.status}`,
      502
    );
  }

  let etaMinutes = 0;
  if (data.status === 'OK' && data.routes && data.routes.length > 0) {
    const firstLeg = data.routes[0].legs[0];
    if (firstLeg) {
      etaMinutes = Math.ceil(firstLeg.duration.value / 60);
    }
  }

  const { firstName, phone, email } = job.customer;
  const message = `Hi ${firstName}, your technician is on the way and will arrive in approximately ${etaMinutes} minutes.`;

  const notifications: NotifyEtaResult['notifications'] = {
    sms: 'skipped',
    email: 'skipped',
  };

  // Send SMS via Twilio
  if (
    env.TWILIO_ACCOUNT_SID &&
    env.TWILIO_AUTH_TOKEN &&
    env.TWILIO_PHONE_NUMBER &&
    phone
  ) {
    try {
      const twilioClient = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
      await twilioClient.messages.create({
        body: message,
        from: env.TWILIO_PHONE_NUMBER,
        to: phone,
      });
      notifications.sms = 'sent';
    } catch (err) {
      console.error('[ETA Notify] SMS send failed:', err);
      notifications.sms = 'failed';
    }
  }

  // Send Email via SendGrid SMTP (nodemailer)
  if (env.SENDGRID_API_KEY && email) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        auth: {
          user: 'apikey',
          pass: env.SENDGRID_API_KEY,
        },
      });

      await transporter.sendMail({
        from: 'noreply@tradeflow.app',
        to: email,
        subject: 'Your technician is on the way',
        html: `<p>${message}</p>`,
      });
      notifications.email = 'sent';
    } catch (err) {
      console.error('[ETA Notify] Email send failed:', err);
      notifications.email = 'failed';
    }
  }

  return {
    eta_minutes: etaMinutes,
    notifications,
  };
}
