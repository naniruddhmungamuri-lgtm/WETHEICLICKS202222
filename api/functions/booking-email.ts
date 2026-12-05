import nodemailer from 'nodemailer';
import { readJsonBody, sendJson, type ServerlessReq, type ServerlessRes } from '../_supabaseHelper';

const DEFAULT_ADMIN_EMAIL = 'naniruddhmungamuri@gmail.com';
const BRAND_SENDER_EMAIL = 'iclicks@wetheiclicks.com';

function sanitizeText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const body = await readJsonBody(req);
  const rawBooking = body.booking as Record<string, unknown> | undefined;
  if (!rawBooking || !rawBooking.email) {
    sendJson(res, 400, { error: 'Valid booking object with email is required' });
    return;
  }

  const booking = {
    id: sanitizeText(rawBooking.id, 40) || `BK-${Math.floor(1000 + Math.random() * 9000)}`,
    fullName: sanitizeText(rawBooking.fullName, 120) || 'Client',
    contactNumber: sanitizeText(rawBooking.contactNumber, 40),
    email: sanitizeText(rawBooking.email, 120),
    eventType: sanitizeText(rawBooking.eventType, 500) || 'Custom Shoot',
    city: sanitizeText(rawBooking.city, 80),
    eventDate: sanitizeText(rawBooking.eventDate, 30),
    location: sanitizeText(rawBooking.location, 300) || 'N/A',
    preferredCallTime: sanitizeText(rawBooking.preferredCallTime, 60) || 'Morning (10 AM - 12 PM)',
    customFieldsData:
      rawBooking.customFieldsData && typeof rawBooking.customFieldsData === 'object'
        ? (rawBooking.customFieldsData as Record<string, string>)
        : {},
  };

  const extraAdmin = sanitizeText(body.adminEmail, 120);
  const adminRecipients = Array.from(
    new Set(
      [
        DEFAULT_ADMIN_EMAIL,
        extraAdmin && extraAdmin.includes('@') && !extraAdmin.toLowerCase().endsWith('@iclicks.studio')
          ? extraAdmin
          : '',
      ].filter(Boolean)
    )
  );

  const adminSubject = `[New Booking #${booking.id}] ${booking.fullName} — ${booking.eventType} (${booking.city})`;
  const clientSubject = `Thanks for choosing wetheiclicks! [Booking #${booking.id}]`;
  const customRows = Object.entries(booking.customFieldsData)
    .filter(([, v]) => Boolean(v))
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">${escapeHtml(k)}</td><td style="padding:8px 12px;color:#f8fafc;border-bottom:1px solid #1e293b;">${escapeHtml(v)}</td></tr>`
    )
    .join('');

  const adminHtml = `
    <div style="font-family:Arial,sans-serif;background:#070b13;color:#f8fafc;padding:28px;border-radius:14px;max-width:620px;margin:0 auto;border:1px solid #1e293b;">
      <div style="border-bottom:1px solid #1e293b;padding-bottom:16px;margin-bottom:20px;">
        <p style="margin:0;color:#00cbfe;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold;">iCLICKS • New Booking Alert</p>
        <h2 style="margin:6px 0 0;color:#ffffff;font-size:22px;">Booking Reference #${escapeHtml(booking.id)}</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Client Name</td><td style="padding:8px 12px;color:#ffffff;font-weight:bold;border-bottom:1px solid #1e293b;">${escapeHtml(booking.fullName)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Phone</td><td style="padding:8px 12px;color:#00cbfe;font-weight:bold;border-bottom:1px solid #1e293b;">${escapeHtml(booking.contactNumber)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Client Email</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.email)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Shoot Type</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.eventType)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">City &amp; Date</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.city)} · ${escapeHtml(booking.eventDate)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Venue / Location</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.location)}</td></tr>
        <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Preferred Call Time</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.preferredCallTime)}</td></tr>
        ${customRows}
      </table>
    </div>
  `;

  const clientHtml = `
    <div style="font-family:Arial,sans-serif;background:#070b13;color:#f8fafc;padding:28px;border-radius:14px;max-width:620px;margin:0 auto;border:1px solid #1e293b;">
      <p style="margin:0;color:#00cbfe;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold;">wetheiclicks • iCLICKS</p>
      <h2 style="margin:8px 0 12px;color:#ffffff;font-size:22px;">Thanks for Choosing wetheiclicks!</h2>
      <p style="color:#cbd5e1;font-size:14px;line-height:1.6;">
        Hi ${escapeHtml(booking.fullName)}, thanks for choosing <strong>wetheiclicks</strong>! Our customer support team will contact you shortly regarding your booking inquiry (Reference <strong>#${escapeHtml(booking.id)}</strong>).
      </p>
      <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;color:#e2e8f0;line-height:1.6;">
        <div><strong>Shoot:</strong> ${escapeHtml(booking.eventType)}</div>
        <div><strong>City &amp; Date:</strong> ${escapeHtml(booking.city)} · ${escapeHtml(booking.eventDate)}</div>
        <div><strong>Preferred Call Window:</strong> ${escapeHtml(booking.preferredCallTime)}</div>
      </div>
      <p style="color:#cbd5e1;font-size:13px;line-height:1.6;">
        Need immediate help? Reply directly to this email or write to <a href="mailto:${BRAND_SENDER_EMAIL}" style="color:#00cbfe;">${BRAND_SENDER_EMAIL}</a>.
      </p>
    </div>
  `;

  const adminText = [
    `NEW BOOKING RECEIVED — iCLICKS`,
    `Booking ID: ${booking.id}`,
    `Client: ${booking.fullName}`,
    `Phone: ${booking.contactNumber}`,
    `Email: ${booking.email}`,
    `Event: ${booking.eventType}`,
    `City: ${booking.city}`,
    `Event Date: ${booking.eventDate}`,
    `Venue: ${booking.location}`,
    `Call Window: ${booking.preferredCallTime}`,
  ].join('\n');

  const clientText = `Hi ${booking.fullName}, thanks for choosing wetheiclicks! Our customer support will contact you shortly during your preferred call window (${booking.preferredCallTime}). Booking Reference #${booking.id} (${booking.eventType} in ${booking.city} on ${booking.eventDate}).`;
  const mailtoUrl = `mailto:${encodeURIComponent(DEFAULT_ADMIN_EMAIL)}?subject=${encodeURIComponent(adminSubject)}&body=${encodeURIComponent(adminText)}`;
  const timestamp = new Date().toISOString();

  if (process.env.RESEND_API_KEY) {
    const fromAddress = process.env.RESEND_FROM_EMAIL || `iCLICKS <${BRAND_SENDER_EMAIL}>`;
    let adminSent = false;
    let clientSent = false;

    try {
      const r1 = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: adminRecipients,
          reply_to: booking.email,
          subject: adminSubject,
          html: adminHtml,
          text: adminText,
        }),
      });
      adminSent = r1.ok;
    } catch {}

    try {
      const r2 = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [booking.email],
          reply_to: BRAND_SENDER_EMAIL,
          subject: clientSubject,
          html: clientHtml,
          text: clientText,
        }),
      });
      clientSent = r2.ok;
    } catch {}

    if (adminSent || clientSent) {
      sendJson(res, 200, {
        success: true,
        delivered: true,
        mode: 'SENT',
        provider: 'Resend Email API',
        timestamp,
        mailtoUrl,
        functionName: 'sendBookingConfirmationEmails',
        clientEmailStatus: { to: booking.email, subject: clientSubject, status: clientSent ? 'SENT' : 'FAILED' },
        adminEmailStatus: { to: DEFAULT_ADMIN_EMAIL, subject: adminSubject, status: adminSent ? 'SENT' : 'FAILED' },
      });
      return;
    }
  }

  const gmailAppPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const gmailUser = (process.env.GMAIL_USER || DEFAULT_ADMIN_EMAIL).trim();
  const hasGmail = Boolean(gmailUser && gmailAppPass);
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

  if (hasGmail || hasSmtp) {
    try {
      const transporter = hasGmail
        ? nodemailer.createTransport({
            service: 'gmail',
            auth: { user: gmailUser, pass: gmailAppPass },
          })
        : nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          });

      const adminFromAddr =
        process.env.SMTP_FROM || (hasGmail ? gmailUser : process.env.SMTP_USER) || BRAND_SENDER_EMAIL;
      const clientFromAddr = process.env.SMTP_FROM || BRAND_SENDER_EMAIL;
      let adminSent = false;
      let clientSent = false;

      try {
        await transporter.sendMail({
          from: `iCLICKS Bookings <${adminFromAddr}>`,
          to: adminRecipients.join(', '),
          replyTo: booking.email,
          subject: adminSubject,
          text: adminText,
          html: adminHtml,
        });
        adminSent = true;
      } catch {}

      try {
        await transporter.sendMail({
          from: `iCLICKS <${clientFromAddr}>`,
          to: booking.email,
          replyTo: BRAND_SENDER_EMAIL,
          subject: clientSubject,
          text: clientText,
          html: clientHtml,
        });
        clientSent = true;
      } catch {}

      if (adminSent || clientSent) {
        sendJson(res, 200, {
          success: true,
          delivered: true,
          mode: 'SENT',
          provider: hasGmail ? 'Gmail SMTP' : 'Custom SMTP Server',
          timestamp,
          mailtoUrl,
          functionName: 'sendBookingConfirmationEmails',
          clientEmailStatus: { to: booking.email, subject: clientSubject, status: clientSent ? 'SENT' : 'FAILED' },
          adminEmailStatus: { to: DEFAULT_ADMIN_EMAIL, subject: adminSubject, status: adminSent ? 'SENT' : 'FAILED' },
        });
        return;
      }
    } catch {}
  }

  sendJson(res, 200, {
    success: true,
    delivered: false,
    mode: 'LINK_READY',
    provider: 'Unconfigured (Client Fallback)',
    timestamp,
    mailtoUrl,
    message: `Set GMAIL_APP_PASSWORD or RESEND_API_KEY in environment variables for instant automated emails to ${DEFAULT_ADMIN_EMAIL}.`,
    functionName: 'sendBookingConfirmationEmails',
    clientEmailStatus: { to: booking.email, subject: clientSubject, status: 'LINK_READY' },
    adminEmailStatus: { to: DEFAULT_ADMIN_EMAIL, subject: adminSubject, status: 'LINK_READY' },
  });
}
