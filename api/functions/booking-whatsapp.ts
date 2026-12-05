import { readJsonBody, sendJson, type ServerlessReq, type ServerlessRes } from '../_supabaseHelper';

function sanitizeText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const body = await readJsonBody(req);
  const booking = (body.booking as Record<string, unknown> | undefined) || {};
  const adminWhatsApp = typeof body.adminWhatsApp === 'string' ? body.adminWhatsApp : '';
  const digits = (adminWhatsApp || '919876543210').replace(/[^0-9]/g, '');
  const adminNumber = digits.length === 10 ? `91${digits}` : digits || '919876543210';

  const formattedMessage = [
    `🎬 *NEW BOOKING RECEIVED — iCLICKS*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `*Booking ID:* ${sanitizeText(booking.id, 30) || 'Pending'}`,
    `*Client:* ${sanitizeText(booking.fullName, 100)}`,
    `*Phone:* ${sanitizeText(booking.contactNumber, 30)}`,
    `*Email:* ${sanitizeText(booking.email, 100)}`,
    `*Event:* ${sanitizeText(booking.eventType, 120)}`,
    `*City:* ${sanitizeText(booking.city, 60)}`,
    `*Event Date:* ${sanitizeText(booking.eventDate, 30)}`,
    `*Location:* ${sanitizeText(booking.location, 250) || 'N/A'}`,
    `*Call Window:* ${sanitizeText(booking.preferredCallTime, 60) || 'Morning (10 AM - 12 PM)'}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Status: ${sanitizeText(booking.status, 30) || 'Pending'}`,
  ].join('\n');

  sendJson(res, 200, {
    success: true,
    delivered: false,
    mode: 'LINK_READY',
    provider: 'WhatsApp Direct',
    adminNumber,
    whatsappUrl: `https://wa.me/${adminNumber}?text=${encodeURIComponent(formattedMessage)}`,
    formattedMessage,
    timestamp: new Date().toISOString(),
  });
}
