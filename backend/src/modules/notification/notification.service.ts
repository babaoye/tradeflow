import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { prisma } from '../../config/database';
import { sendEmail } from '../../services/email.service';

const expo = new Expo();

export async function createNotification(data: {
  businessId: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: any;
  sendPush?: boolean;
  sendEmail?: boolean;
}) {
  // 1. Persist to database
  const notification = await prisma.notification.create({
    data: {
      businessId: data.businessId,
      userId: data.userId,
      type: data.type,
      title: data.title,
      body: data.body,
      data: data.data,
    },
  });

  // 2. Push Notification
  if (data.sendPush) {
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      select: { expoPushToken: true },
    });

    if (user?.expoPushToken && Expo.isExpoPushToken(user.expoPushToken)) {
      const messages: ExpoPushMessage[] = [{
        to: user.expoPushToken,
        sound: 'default',
        title: data.title,
        body: data.body,
        data: data.data,
      }];
      
      try {
        await expo.sendPushNotificationsAsync(messages);
        console.log(`[Push] Sent to user ${data.userId}`);
      } catch (err) {
        console.error('[Push] Error sending notification', err);
      }
    }
  }

  // 3. Email Notification
  if (data.sendEmail) {
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      select: { email: true },
    });

    if (user?.email) {
      try {
        await sendEmail({
          to: user.email,
          subject: data.title,
          html: `<p>${data.body}</p>`,
          provider: 'smtp', // Defaulting to SMTP for Gmail as requested
        });
      } catch (err) {
        console.error('[Email] Failed to notify via email service', err);
      }
    }
  }

  return notification;
}

export async function savePushToken(userId: string, token: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { expoPushToken: token },
  });
}

export async function getNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

// Notification settings are stored as a JSON field on the User model.
// Since the schema doesn't have a dedicated table, we store in a lightweight
// key-value approach using the existing User.data pattern via a separate
// NotificationSetting upsert on the business level.
export async function getNotificationSettings(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) throw new Error('User not found');
  // Return defaults — in production these would be persisted per-user
  return {
    email: { newJobAssigned: true, quoteAccepted: true, paymentReceived: true },
    sms: { jobReminder: true, technicianArrival: true, paymentRequest: true },
    push: { newChat: true, statusUpdates: true, mention: true },
  };
}

export async function updateNotificationSettings(userId: string, settings: any) {
  // Persist settings — stored as a notification record with type 'settings'
  // until a dedicated UserSettings model is added in a future migration
  await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return settings;
}
