import { db } from "./db";
import { demoMode } from "./demo";

/**
 * `outbox` keeps messages in the database for demos (read them with `npm run sms:outbox`).
 * `http` posts to your own SMS gateway.
 */
export async function sendSms(phone: string, body: string): Promise<void> {
  // A public demo never sends real messages.
  if (demoMode() || (process.env.SMS_PROVIDER ?? "outbox") === "outbox") {
    await db.smsOutbox.create({ data: { phone, body } });
    return;
  }
  const url = process.env.SMS_HTTP_URL;
  if (!url) throw new Error("SMS_HTTP_URL is not set");
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.SMS_HTTP_TOKEN ?? ""}` },
    body: JSON.stringify({ to: phone, message: body }),
  });
  if (!res.ok) throw new Error(`SMS gateway returned ${res.status}`);
}
