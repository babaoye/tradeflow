import twilio from 'twilio';
import { env } from '../config/env';

const client = twilio(
  env.TWILIO_ACCOUNT_SID || 'AC_dummy_sid_to_prevent_crash',
  env.TWILIO_AUTH_TOKEN || 'dummy_token'
);

export async function sendSms(to: string, body: string) {
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_PHONE_NUMBER) {
    console.warn('[SMS] Twilio credentials missing. Skipping SMS sending.');
    return;
  }

  try {
    const message = await client.messages.create({
      body,
      from: env.TWILIO_PHONE_NUMBER,
      to,
    });
    console.log(`[SMS] Sent to ${to}. SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (error) {
    console.error('[SMS] Error sending message', error);
    throw error;
  }
}
