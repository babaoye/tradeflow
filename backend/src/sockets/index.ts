import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { saveLocation } from '../modules/gps/gps.service';
import { postLocationSchema } from '../modules/gps/gps.schema';
import { createMessage } from '../modules/message/message.service';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { isWithinGeofence } from '../utils/geofence';
import { updateJobStatus } from '../modules/job/job.service';

// ─── Augment socket data with authenticated user ──────────────────────────────

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    businessId: string;
    email: string;
    role: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string | null;
  };
}

// ─── Singleton io instance ────────────────────────────────────────────────────

let io: SocketIOServer;

// ─── initSocket ───────────────────────────────────────────────────────────────

export function initSocket(server: HttpServer): SocketIOServer {
  io = new SocketIOServer(server, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    // Use polling + websocket transport for broad compatibility
    transports: ['websocket', 'polling'],
  });

  // ── JWT authentication middleware ──────────────────────────────────────────
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;

      if (!token) {
        return next(new Error('Authentication error: no token provided'));
      }

      const payload = verifyAccessToken(token);

      socket.data = {
        userId: payload.id as string,
        businessId: payload.businessId as string,
        email: payload.email as string,
        role: (payload.role as string) || 'technician',
      };

      next();
    } catch {
      next(new Error('Authentication error: invalid or expired token'));
    }
  });

  // ── Connection handler ─────────────────────────────────────────────────────
  io.on('connection', (socket: AuthenticatedSocket) => {
    const { userId, businessId } = socket.data;
    const room = `business:${businessId}`;

    // Join the tenant-scoped room
    socket.join(room);

    console.log(`[Socket] User ${userId} connected — joined room ${room}`);

    // ── gps:update ───────────────────────────────────────────────────────────
    socket.on('gps:update', async (payload: unknown) => {
      try {
        // Validate payload
        const parsed = postLocationSchema.safeParse(payload);
        if (!parsed.success) {
          socket.emit('gps:error', {
            message: 'Invalid GPS payload',
            errors: parsed.error.flatten().fieldErrors,
          });
          return;
        }

        const { latitude, longitude, accuracy, recorded_at } = parsed.data;

        // Persist to DB
        await saveLocation(userId, businessId, parsed.data);

        // Broadcast to all sockets in the business room (including sender)
        io.to(room).emit('gps:location', {
          userId,
          user: {
            id: userId,
            firstName: socket.data.firstName ?? null,
            lastName: socket.data.lastName ?? null,
            avatarUrl: socket.data.avatarUrl ?? null,
          },
          latitude,
          longitude,
          accuracy: accuracy ?? null,
          recorded_at: recorded_at ?? new Date().toISOString(),
        });

        // ── Geofencing: check if technician has arrived at a job site ────────
        try {
          const scheduledJobs = await prisma.job.findMany({
            where: {
              businessId,
              assignedTo: userId,
              status: 'scheduled',
              latitude: { not: null },
              longitude: { not: null },
            },
            select: {
              id: true,
              title: true,
              latitude: true,
              longitude: true,
            },
          });

          for (const job of scheduledJobs) {
            const jobLat = Number(job.latitude);
            const jobLng = Number(job.longitude);

            if (isWithinGeofence(latitude, longitude, jobLat, jobLng)) {
              // Transition job to in_progress (this also prevents re-triggering
              // since the job will no longer have status 'scheduled')
              await updateJobStatus(businessId, job.id, 'in_progress');

              // Notify the business room
              io.to(room).emit('geofence:arrived', {
                userId,
                jobId: job.id,
                jobTitle: job.title,
                latitude,
                longitude,
              });

              console.log(
                `[Socket] Geofence arrived: user ${userId} at job ${job.id} (${job.title})`
              );
            }
          }
        } catch (geoErr) {
          console.error('[Socket] Geofence check error:', geoErr);
        }
      } catch (err) {
        console.error('[Socket] gps:update error:', err);
        socket.emit('gps:error', { message: 'Failed to save location' });
      }
    });

    // ── chat:message ─────────────────────────────────────────────────────────
    socket.on('chat:message', async (data: any) => {
      try {
        const { recipientId, body, jobId } = data;
        
        // Persist message
        const message = await createMessage({
          businessId,
          jobId,
          senderType: socket.data.role === 'admin' ? 'business' : 'technician',
          senderId: userId,
          recipientType: 'technician', // Simplification for MVP
          recipientId,
          body,
        });

        // Emit to recipient's private room
        io.to(`user:${recipientId}`).emit('chat:receive', message);
        
        // Also emit back to sender (for multiple device sync)
        socket.emit('chat:sent', message);

        console.log(`[Socket] Message from ${userId} to ${recipientId}: ${body.slice(0, 20)}...`);
      } catch (err) {
        console.error('[Socket] chat:message error:', err);
      }
    });

    // ── Join private room ────────────────────────────────────────────────────
    socket.join(`user:${userId}`);

    // ── Disconnect ───────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User ${userId} disconnected — reason: ${reason}`);
    });
  });

  console.log('[Socket] Socket.io server initialized');
  return io;
}

export { io };
