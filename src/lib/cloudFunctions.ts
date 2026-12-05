import { Booking } from '../types';

export interface EmailTriggerResult {
  success: boolean;
  delivered: boolean;
  mode: 'SENT' | 'LINK_READY' | 'FAILED';
  provider: string;
  timestamp: string;
  mailtoUrl: string;
  message?: string;
  clientEmailStatus: {
    to: string;
    subject: string;
    status: 'SENT' | 'LINK_READY' | 'FAILED';
  };
  adminEmailStatus: {
    to: string;
    subject: string;
    status: 'SENT' | 'LINK_READY' | 'FAILED';
  };
  functionName: string;
}

const DEFAULT_OWNER_EMAIL = 'naniruddhmungamuri@gmail.com';
const PUBLIC_CONTACT_EMAIL = 'iclicks@wetheiclicks.com';

export function resolveOwnerEmail(_configuredEmail?: string): string {
  return DEFAULT_OWNER_EMAIL;
}

export function buildBookingMailtoUrl(booking: Booking): string {
  const subject = `[New Booking #${booking.id}] ${booking.fullName} — ${booking.eventType} (${booking.city})`;
  const body = [
    `New Booking Received — iCLICKS`,
    ``,
    `Booking ID: ${booking.id}`,
    `Client Name: ${booking.fullName}`,
    `Phone: ${booking.contactNumber}`,
    `Client Email: ${booking.email}`,
    `Description of Shoot: ${booking.eventType}`,
    `City: ${booking.city}`,
    `Event Date: ${booking.eventDate}`,
    `Venue / Location: ${booking.location || 'N/A'}`,
    `Preferred Call Window: ${booking.preferredCallTime}`,
  ].join('\n');
  return `mailto:${encodeURIComponent(PUBLIC_CONTACT_EMAIL)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Triggers real booking notification emails to the owner and confirmation to the client.
 * Uses server-side Nodemailer/Resend when configured, or falls back to FormSubmit.co for static deployments.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 3500
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function triggerBookingConfirmationEmails(
  booking: Booking,
  adminEmail?: string
): Promise<EmailTriggerResult> {
  const targetAdminEmail = resolveOwnerEmail(adminEmail);
  const mailtoUrl = buildBookingMailtoUrl(booking);
  const adminSubject = `[New Booking #${booking.id}] ${booking.fullName} - ${booking.eventType} (${booking.city})`;
  const clientSubject = `Thanks for choosing wetheiclicks! [Booking #${booking.id}]`;

  try {
    const response = await fetchWithTimeout(
      '/api/functions/booking-email',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking, adminEmail: targetAdminEmail }),
      },
      3500
    );

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as EmailTriggerResult;
      if (data.delivered) {
        return data;
      }
    }
  } catch (error) {
    console.warn('[Booking Email] Server endpoint unavailable or timed out, trying FormSubmit fallback:', error);
  }

  // Zero-config fallback via FormSubmit.co AJAX endpoint (bounded timeout so UI never hangs)
  try {
    const autoResponseGreeting = `Hi ${booking.fullName}, thanks for choosing wetheiclicks! Our customer support will contact you shortly during your preferred call window (${booking.preferredCallTime}). Booking Reference: #${booking.id} (${booking.eventType} in ${booking.city} on ${booking.eventDate}).`;
    const formSubmitRes = await fetchWithTimeout(
      `https://formsubmit.co/ajax/${encodeURIComponent(targetAdminEmail)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: adminSubject,
          _replyto: booking.email,
          _template: 'table',
          _captcha: 'false',
          _autoresponse: autoResponseGreeting,
          email: booking.email,
          Booking_ID: booking.id,
          Client_Name: booking.fullName,
          Phone: booking.contactNumber,
          Email: booking.email,
          Event_Type: booking.eventType,
          City: booking.city,
          Event_Date: booking.eventDate,
          Venue_Location: booking.location || 'N/A',
          Preferred_Call_Time: booking.preferredCallTime,
        }),
      },
      15000
    );

    if (formSubmitRes.ok) {
      const payload = await formSubmitRes.json().catch(() => null);
      const isOk = payload?.success === true || payload?.success === 'true';
      const rawMsg = typeof payload?.message === 'string' ? payload.message : '';
      if (isOk) {
        return {
          success: true,
          delivered: true,
          mode: 'SENT',
          provider: 'FormSubmit Direct',
          timestamp: new Date().toISOString(),
          mailtoUrl,
          message: `Booking notification emailed to ${targetAdminEmail} and greeting sent to ${booking.email}.`,
          clientEmailStatus: {
            to: booking.email,
            subject: clientSubject,
            status: 'SENT',
          },
          adminEmailStatus: {
            to: targetAdminEmail,
            subject: adminSubject,
            status: 'SENT',
          },
          functionName: 'sendBookingConfirmationEmails',
        };
      }
      if (/activat/i.test(rawMsg)) {
        return {
          success: true,
          delivered: false,
          mode: 'LINK_READY',
          provider: 'FormSubmit Activation Pending',
          timestamp: new Date().toISOString(),
          mailtoUrl,
          message: `Check ${targetAdminEmail} (including Spam) once to click FormSubmit's "Activate Form" link so future bookings arrive automatically.`,
          clientEmailStatus: {
            to: booking.email,
            subject: clientSubject,
            status: 'LINK_READY',
          },
          adminEmailStatus: {
            to: targetAdminEmail,
            subject: adminSubject,
            status: 'LINK_READY',
          },
          functionName: 'sendBookingConfirmationEmails',
        };
      }
    }
  } catch (err) {
    console.warn('[Booking Email] FormSubmit fallback failed:', err);
  }

  return {
    success: true,
    delivered: false,
    mode: 'LINK_READY',
    provider: 'Email App Fallback',
    timestamp: new Date().toISOString(),
    mailtoUrl,
    message: `Add GMAIL_APP_PASSWORD or RESEND_API_KEY in hosting Secrets for instant automated emails to ${targetAdminEmail}.`,
    clientEmailStatus: {
      to: booking.email,
      subject: clientSubject,
      status: 'LINK_READY',
    },
    adminEmailStatus: {
      to: targetAdminEmail,
      subject: adminSubject,
      status: 'LINK_READY',
    },
    functionName: 'sendBookingConfirmationEmails',
  };
}

export interface WhatsAppTriggerResult {
  success: boolean;
  delivered: boolean;
  mode: 'SENT' | 'LINK_READY' | 'FAILED';
  provider: string;
  adminNumber: string;
  whatsappUrl: string;
  formattedMessage: string;
  timestamp: string;
}

export function buildFallbackWhatsAppAlert(booking: Booking, adminWhatsApp?: string): WhatsAppTriggerResult {
  const digits = (adminWhatsApp || '919876543210').replace(/[^0-9]/g, '');
  const adminNumber = digits.length === 10 ? `91${digits}` : digits || '919876543210';
  const formattedMessage = [
    `🎬 *NEW BOOKING RECEIVED — iCLICKS*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `*Booking ID:* ${booking.id}`,
    `*Client:* ${booking.fullName}`,
    `*Phone:* ${booking.contactNumber}`,
    `*Email:* ${booking.email}`,
    `*Event:* ${booking.eventType}`,
    `*City:* ${booking.city}`,
    `*Event Date:* ${booking.eventDate}`,
    `*Location:* ${booking.location || 'N/A'}`,
    `*Call Window:* ${booking.preferredCallTime}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Status: ${booking.status}`,
  ].join('\n');

  return {
    success: true,
    delivered: false,
    mode: 'LINK_READY',
    provider: 'WhatsApp Direct',
    adminNumber,
    whatsappUrl: `https://wa.me/${adminNumber}?text=${encodeURIComponent(formattedMessage)}`,
    formattedMessage,
    timestamp: new Date().toISOString(),
  };
}

export async function triggerAdminWhatsAppAlert(
  booking: Booking,
  adminWhatsApp?: string
): Promise<WhatsAppTriggerResult> {
  try {
    const response = await fetchWithTimeout(
      '/api/functions/booking-whatsapp',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking, adminWhatsApp }),
      },
      2500
    );

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as WhatsAppTriggerResult;
      return data;
    }
  } catch (error) {
    console.warn('[WhatsApp Alert] Backend call unavailable or timed out, falling back to direct WhatsApp link:', error);
  }

  return buildFallbackWhatsAppAlert(booking, adminWhatsApp);
}
