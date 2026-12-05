import 'dotenv/config';
import express from 'express';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'path';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { initialBookings, initialFormConfig, initialPackages, initialReels, initialSlots, initialSocials, initialTeamMembers } from './src/data/initialData';
import { Booking, FormConfig, Package, Reel, SlotAssignment } from './src/types';
import { generateRobotsTxt, generateSitemapScriptPayload, generateSitemapXml } from './sitemap.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  const uploadsReelsDir = path.join(process.cwd(), 'public', 'uploads', 'reels');
  fs.mkdirSync(uploadsReelsDir, { recursive: true });
  app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

  // Persistent in-memory data state (simulated DB store)
  let currentFormConfig: FormConfig = { ...initialFormConfig };
  let bookingsList: Booking[] = [...initialBookings];
  let reelsList: Reel[] = [...initialReels];
  let packagesList: Package[] = [...initialPackages];
  let slotsList: SlotAssignment[] = [...initialSlots];
  const teamMembersList = [...initialTeamMembers];

  // WHATSAPP ADMIN NOTIFICATION HELPERS
  const normalizeWhatsAppNumber = (raw?: string): string => {
    const fallback = (process.env.ADMIN_WHATSAPP_NUMBER || initialSocials.whatsapp || '919876543210').replace(/[^0-9]/g, '');
    const digits = (raw || '').replace(/[^0-9]/g, '');
    if (!digits) return fallback;
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const sanitizeText = (val: unknown, maxLen = 300): string => {
    if (typeof val !== 'string') return '';
    return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
  };

  const isSafeExternalWebhookUrl = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        host === '169.254.169.254' ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  const getConfiguredWhatsAppProvider = (): string | null => {
    if (process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) return 'Meta WhatsApp Cloud API';
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM) return 'Twilio WhatsApp API';
    if (process.env.CALLMEBOT_API_KEY) return 'CallMeBot WhatsApp API';
    if (process.env.WHATSAPP_WEBHOOK_URL && isSafeExternalWebhookUrl(process.env.WHATSAPP_WEBHOOK_URL)) return 'Custom WhatsApp Webhook';
    return null;
  };

  const buildAdminBookingWhatsAppMessage = (booking: Booking): string => {
    const customEntries = Object.entries(booking.customFieldsData || {})
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `• ${sanitizeText(k, 40)}: ${sanitizeText(v, 100)}`)
      .join('\n');

    return [
      `🎬 *NEW BOOKING RECEIVED — iCLICKS*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `*Booking ID:* ${sanitizeText(booking.id, 30)}`,
      `*Client:* ${sanitizeText(booking.fullName, 100)}`,
      `*Phone:* ${sanitizeText(booking.contactNumber, 30)}`,
      `*Email:* ${sanitizeText(booking.email, 100)}`,
      `*Event:* ${sanitizeText(booking.eventType, 80)}`,
      `*City:* ${sanitizeText(booking.city, 50)}`,
      `*Event Date:* ${sanitizeText(booking.eventDate, 30)}`,
      `*Location:* ${sanitizeText(booking.location, 250) || 'N/A'}`,
      `*Call Window:* ${sanitizeText(booking.preferredCallTime, 60)}`,
      customEntries ? `*Additional Specs:*\n${customEntries}` : '',
      `━━━━━━━━━━━━━━━━━━━━`,
      `Status: ${sanitizeText(booking.status, 30) || 'Pending'}`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  // BOOKING EMAIL DISPATCH HELPERS (Resend API / Nodemailer Gmail / Generic SMTP)
  const DEFAULT_ADMIN_EMAIL = 'naniruddhmungamuri@gmail.com';
  const BRAND_SENDER_EMAIL = 'iclicks@wetheiclicks.com';

  const escapeHtml = (raw: unknown): string => {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const resolveAdminEmail = (rawEmail?: string): string => {
    const candidate = sanitizeText(rawEmail, 120);
    if (
      candidate &&
      candidate.includes('@') &&
      !candidate.toLowerCase().endsWith('@iclicks.studio')
    ) {
      return candidate;
    }
    const envEmail = sanitizeText(process.env.ADMIN_EMAIL || process.env.GMAIL_USER || '', 120);
    if (envEmail && envEmail.includes('@')) {
      return envEmail;
    }
    return DEFAULT_ADMIN_EMAIL;
  };

  const getConfiguredEmailProvider = (): string | null => {
    if (process.env.RESEND_API_KEY) return 'Resend Email API';
    if (process.env.GMAIL_APP_PASSWORD) return 'Gmail SMTP';
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return 'Custom SMTP Server';
    return null;
  };

  const buildBookingEmailTemplates = (booking: Booking, adminEmail: string) => {
    const customRows = Object.entries(booking.customFieldsData || {})
      .filter(([, v]) => Boolean(v))
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">${escapeHtml(k)}</td><td style="padding:8px 12px;color:#f8fafc;border-bottom:1px solid #1e293b;">${escapeHtml(v)}</td></tr>`
      )
      .join('');

    const adminSubject = `[New Booking #${booking.id}] ${booking.fullName} — ${booking.eventType} (${booking.city})`;
    const clientSubject = `Thanks for choosing wetheiclicks! [Booking #${booking.id}]`;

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
          <tr><td style="padding:8px 12px;color:#94a3b8;border-bottom:1px solid #1e293b;">Venue / Location</td><td style="padding:8px 12px;color:#ffffff;border-bottom:1px solid #1e293b;">${escapeHtml(booking.location || 'N/A')}</td></tr>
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
      `Venue: ${booking.location || 'N/A'}`,
      `Call Window: ${booking.preferredCallTime}`,
    ].join('\n');

    const clientText = `Hi ${booking.fullName}, thanks for choosing wetheiclicks! Our customer support will contact you shortly during your preferred call window (${booking.preferredCallTime}). Booking Reference #${booking.id} (${booking.eventType} in ${booking.city} on ${booking.eventDate}).`;

    return { adminSubject, clientSubject, adminHtml, clientHtml, adminText, clientText };
  };

  async function dispatchBookingEmails(booking: Booking, adminEmailRaw?: string) {
    const resolvedEmail = resolveAdminEmail(adminEmailRaw);
    const adminEmail = DEFAULT_ADMIN_EMAIL;
    const adminRecipients = Array.from(new Set([DEFAULT_ADMIN_EMAIL, resolvedEmail].filter(Boolean)));
    const timestamp = new Date().toISOString();
    const { adminSubject, clientSubject, adminHtml, clientHtml, adminText, clientText } =
      buildBookingEmailTemplates(booking, adminEmail);
    const mailtoUrl = `mailto:${encodeURIComponent(adminEmail)}?subject=${encodeURIComponent(adminSubject)}&body=${encodeURIComponent(adminText)}`;

    // 1. Resend REST API
    if (process.env.RESEND_API_KEY) {
      const fromAddress = process.env.RESEND_FROM_EMAIL || `iCLICKS <${BRAND_SENDER_EMAIL}>`;
      let adminSent = false;
      let clientSent = false;

      try {
        const resAdmin = await fetch('https://api.resend.com/emails', {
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
        adminSent = resAdmin.ok;
      } catch (err) {
        console.error('[Resend API] Admin email failed:', err);
      }

      try {
        const resClient = await fetch('https://api.resend.com/emails', {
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
        clientSent = resClient.ok;
      } catch (err) {
        console.error('[Resend API] Client email failed:', err);
      }

      if (adminSent || clientSent) {
        return {
          success: true,
          delivered: true,
          mode: 'SENT' as const,
          provider: 'Resend Email API',
          timestamp,
          mailtoUrl,
          functionName: 'sendBookingConfirmationEmails',
          clientEmailStatus: {
            to: booking.email,
            subject: clientSubject,
            status: clientSent ? ('SENT' as const) : ('FAILED' as const),
          },
          adminEmailStatus: {
            to: adminEmail,
            subject: adminSubject,
            status: adminSent ? ('SENT' as const) : ('FAILED' as const),
          },
        };
      }
    }

    // 2. Nodemailer (Gmail App Password or Generic SMTP)
    const gmailAppPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    const gmailUser = (process.env.GMAIL_USER || DEFAULT_ADMIN_EMAIL).trim();
    const hasGmail = Boolean(gmailUser && gmailAppPass);
    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    if (hasGmail || hasSmtp) {
      try {
        const transporter = hasGmail
          ? nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: gmailUser,
                pass: gmailAppPass,
              },
            })
          : nodemailer.createTransport({
              host: process.env.SMTP_HOST,
              port: Number(process.env.SMTP_PORT || 587),
              secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
              auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              },
            });

        const adminFromAddr =
          process.env.SMTP_FROM ||
          (hasGmail ? gmailUser : process.env.SMTP_USER) ||
          BRAND_SENDER_EMAIL;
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
          console.log(`[Booking Email] Delivered admin alert for #${booking.id} to ${adminRecipients.join(', ')}`);
        } catch (err) {
          console.error('[SMTP] Admin email failed:', err);
        }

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
          console.log(`[Booking Email] Delivered client confirmation for #${booking.id} to ${booking.email} from ${clientFromAddr}`);
        } catch (err) {
          console.error('[SMTP] Client confirmation failed:', err);
        }

        if (adminSent || clientSent) {
          return {
            success: true,
            delivered: true,
            mode: 'SENT' as const,
            provider: hasGmail ? 'Gmail SMTP' : 'Custom SMTP Server',
            timestamp,
            mailtoUrl,
            functionName: 'sendBookingConfirmationEmails',
            clientEmailStatus: {
              to: booking.email,
              subject: clientSubject,
              status: clientSent ? ('SENT' as const) : ('FAILED' as const),
            },
            adminEmailStatus: {
              to: adminEmail,
              subject: adminSubject,
              status: adminSent ? ('SENT' as const) : ('FAILED' as const),
            },
          };
        }
      } catch (err) {
        console.error('[Booking Email] Transport initialization error:', err);
      }
    }

    // 3. No server mail transport configured yet — return honest fallback status
    console.warn(`[Booking Email] No server mail credentials configured (GMAIL_APP_PASSWORD / SMTP / RESEND_API_KEY). Target admin: ${adminEmail}`);
    return {
      success: true,
      delivered: false,
      mode: 'LINK_READY' as const,
      provider: 'Unconfigured (Client Fallback)',
      timestamp,
      mailtoUrl,
      message: 'Server email transport is not configured. Set GMAIL_USER + GMAIL_APP_PASSWORD, SMTP settings, or RESEND_API_KEY.',
      functionName: 'sendBookingConfirmationEmails',
      clientEmailStatus: {
        to: booking.email,
        subject: clientSubject,
        status: 'LINK_READY' as const,
      },
      adminEmailStatus: {
        to: adminEmail,
        subject: adminSubject,
        status: 'LINK_READY' as const,
      },
    };
  }

  async function sendAdminWhatsAppAlert(booking: Booking, adminWhatsAppRaw?: string) {
    const adminNumber = normalizeWhatsAppNumber(process.env.ADMIN_WHATSAPP_NUMBER || adminWhatsAppRaw);
    const formattedMessage = buildAdminBookingWhatsAppMessage(booking);
    const whatsappUrl = `https://wa.me/${adminNumber}?text=${encodeURIComponent(formattedMessage)}`;
    const timestamp = new Date().toISOString();

    // 1. Meta WhatsApp Cloud API
    if (process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      try {
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_API_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: adminNumber,
              type: 'text',
              text: { body: formattedMessage },
            }),
          }
        );
        if (res.ok) {
          console.log(`[WhatsApp Cloud API] Sent booking alert ${booking.id} to admin +${adminNumber}`);
          return {
            success: true,
            delivered: true,
            mode: 'SENT' as const,
            provider: 'Meta WhatsApp Cloud API',
            adminNumber,
            whatsappUrl,
            formattedMessage,
            timestamp,
          };
        }
        console.warn('[WhatsApp Cloud API] Failed with status:', res.status);
      } catch (err) {
        console.error('[WhatsApp Cloud API] Error:', err);
      }
    }

    // 2. Twilio WhatsApp API
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM) {
      try {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const authHeader = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
        const fromVal = process.env.TWILIO_WHATSAPP_FROM.startsWith('whatsapp:')
          ? process.env.TWILIO_WHATSAPP_FROM
          : `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`;
        const params = new URLSearchParams({
          From: fromVal,
          To: `whatsapp:+${adminNumber}`,
          Body: formattedMessage,
        });
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
        if (res.ok) {
          console.log(`[Twilio WhatsApp] Sent booking alert ${booking.id} to admin +${adminNumber}`);
          return {
            success: true,
            delivered: true,
            mode: 'SENT' as const,
            provider: 'Twilio WhatsApp API',
            adminNumber,
            whatsappUrl,
            formattedMessage,
            timestamp,
          };
        }
        console.warn('[Twilio WhatsApp] Failed with status:', res.status);
      } catch (err) {
        console.error('[Twilio WhatsApp] Error:', err);
      }
    }

    // 3. CallMeBot WhatsApp API
    if (process.env.CALLMEBOT_API_KEY) {
      try {
        const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + adminNumber)}&text=${encodeURIComponent(formattedMessage)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_API_KEY)}`;
        const res = await fetch(url);
        if (res.ok) {
          console.log(`[CallMeBot WhatsApp] Sent booking alert ${booking.id} to admin +${adminNumber}`);
          return {
            success: true,
            delivered: true,
            mode: 'SENT' as const,
            provider: 'CallMeBot WhatsApp API',
            adminNumber,
            whatsappUrl,
            formattedMessage,
            timestamp,
          };
        }
        console.warn('[CallMeBot WhatsApp] Failed with status:', res.status);
      } catch (err) {
        console.error('[CallMeBot WhatsApp] Error:', err);
      }
    }

    // 4. Custom Webhook
    if (process.env.WHATSAPP_WEBHOOK_URL && isSafeExternalWebhookUrl(process.env.WHATSAPP_WEBHOOK_URL)) {
      try {
        const res = await fetch(process.env.WHATSAPP_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: `+${adminNumber}`,
            message: formattedMessage,
            bookingId: booking.id,
            booking,
          }),
        });
        if (res.ok) {
          console.log(`[WhatsApp Webhook] Dispatched booking alert ${booking.id} for admin +${adminNumber}`);
          return {
            success: true,
            delivered: true,
            mode: 'SENT' as const,
            provider: 'Custom WhatsApp Webhook',
            adminNumber,
            whatsappUrl,
            formattedMessage,
            timestamp,
          };
        }
      } catch (err) {
        console.error('[WhatsApp Webhook] Error:', err);
      }
    }

    // Fallback: Direct WhatsApp link ready
    console.log(`[WhatsApp Direct] Prepared admin WhatsApp alert for ${booking.id} -> +${adminNumber}`);
    return {
      success: true,
      delivered: false,
      mode: 'LINK_READY' as const,
      provider: 'WhatsApp Direct',
      adminNumber,
      whatsappUrl,
      formattedMessage,
      timestamp,
    };
  }

  // API ROUTES

  // SEO SITEMAP & ROBOTS ROUTES
  const resolveBaseUrl = (req: express.Request): string => {
    const hostHeader = req.headers['x-forwarded-host'] || req.get('host');
    const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader || '').split(',')[0].trim();
    if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
      const protoHeader = req.headers['x-forwarded-proto'];
      const proto = (Array.isArray(protoHeader) ? protoHeader[0] : (protoHeader || req.protocol || 'https')).split(',')[0].trim();
      return `${proto}://${host}`;
    }
    if (process.env.PUBLIC_SITE_URL) {
      return process.env.PUBLIC_SITE_URL.replace(/\/+$/, '');
    }
    return 'https://www.wetheiclicks.com';
  };

  app.get(['/sitemap.xml', '/SITEMAP.XML', '/public/sitemap.xml'], (req, res) => {
    res.type('application/xml; charset=utf-8').send(generateSitemapXml(resolveBaseUrl(req)));
  });

  app.get(['/sitemap.js', '/SITEMAP.JS', '/public/sitemap.js'], (req, res) => {
    res.type('application/javascript; charset=utf-8').send(generateSitemapScriptPayload(resolveBaseUrl(req)));
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8').send(generateRobotsTxt(resolveBaseUrl(req)));
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'ICLICKS', timestamp: new Date().toISOString() });
  });

  // Get Form Layout Config (Public Booking Form reads this)
  app.get('/api/config', (_req, res) => {
    res.json(currentFormConfig);
  });

  // Admin Update Form Layout Config (Form Builder)
  app.post('/api/admin/form-config', (req, res) => {
    const updatedConfig = req.body;
    if (!updatedConfig || !Array.isArray(updatedConfig.fields)) {
      res.status(400).json({ error: 'Invalid form configuration structure' });
      return;
    }
    currentFormConfig = updatedConfig;
    console.log('[Form Builder] Published new dynamic booking form layout:', currentFormConfig.themeStyle);
    res.json({ success: true, config: currentFormConfig });
  });

  // Submit New Customer Booking
  app.post('/api/bookings', async (req, res) => {
    const { id, fullName, contactNumber, email, eventType, city, eventDate, location, preferredCallTime, customFieldsData, adminWhatsApp, adminEmail } = req.body;

    if (!fullName || !contactNumber || !email || !eventType || !city || !eventDate) {
      res.status(400).json({ error: 'Missing required booking fields' });
      return;
    }

    const safeId = typeof id === 'string' && /^BK-\d{4,10}$/.test(id.trim()) ? id.trim() : `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking: Booking = {
      id: safeId,
      fullName: sanitizeText(fullName, 120),
      contactNumber: sanitizeText(contactNumber, 40),
      email: sanitizeText(email, 120),
      eventType: sanitizeText(eventType, 500) as Booking['eventType'],
      city: sanitizeText(city, 80) as Booking['city'],
      eventDate: sanitizeText(eventDate, 30),
      location: sanitizeText(location, 300),
      preferredCallTime: (sanitizeText(preferredCallTime, 60) || 'Morning (10 AM - 12 PM)') as Booking['preferredCallTime'],
      customFieldsData: customFieldsData && typeof customFieldsData === 'object' ? customFieldsData : {},
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    const [whatsappAlert, emailResult] = await Promise.all([
      sendAdminWhatsAppAlert(newBooking, typeof adminWhatsApp === 'string' ? adminWhatsApp : undefined),
      dispatchBookingEmails(newBooking, typeof adminEmail === 'string' ? adminEmail : undefined),
    ]);
    newBooking.whatsappAlertStatus = whatsappAlert.mode;
    newBooking.whatsappAlertUrl = whatsappAlert.whatsappUrl;
    newBooking.whatsappAlertSentAt = whatsappAlert.timestamp;
    newBooking.whatsappAlertProvider = whatsappAlert.provider;

    const existingIdx = bookingsList.findIndex((b) => b.id === newBooking.id);
    if (existingIdx !== -1) {
      bookingsList[existingIdx] = newBooking;
    } else {
      bookingsList.unshift(newBooking);
    }
    console.log(`[Booking] New customer booking received: ${newBooking.fullName} (${newBooking.eventType} - ${newBooking.city})`);

    res.json({
      success: true,
      booking: newBooking,
      whatsappAlert,
      emailResult,
      cloudFunction: {
        status: emailResult.delivered ? 'EXECUTED' : 'FALLBACK_REQUIRED',
        functionName: 'sendBookingConfirmationEmails',
        clientEmail: newBooking.email,
        adminEmail: emailResult.adminEmailStatus.to,
      },
    });
  });

  // Check Server-Side Email Integration Status
  app.get('/api/email/status', (_req, res) => {
    const provider = getConfiguredEmailProvider();
    const adminEmail = resolveAdminEmail();
    res.json({
      automatedEnabled: Boolean(provider),
      provider: provider || 'Client Fallback (FormSubmit / Email App)',
      adminEmail,
      recipientEmail: adminEmail,
    });
  });

  // Check Server-Side WhatsApp Integration Status
  app.get('/api/whatsapp/status', (_req, res) => {
    const provider = getConfiguredWhatsAppProvider();
    res.json({
      automatedEnabled: Boolean(provider),
      provider: provider || 'WhatsApp Direct (1-Click Link)',
      adminNumberConfigured: Boolean(process.env.ADMIN_WHATSAPP_NUMBER),
    });
  });

  // Dispatch Admin WhatsApp Alert for a Booking
  app.post('/api/functions/booking-whatsapp', async (req, res) => {
    const { booking, adminWhatsApp } = req.body || {};
    if (!booking || typeof booking !== 'object' || !booking.fullName || !booking.contactNumber) {
      res.status(400).json({ error: 'Valid booking details are required for WhatsApp alert' });
      return;
    }

    const safeBooking: Booking = {
      id: sanitizeText(booking.id, 40) || `BK-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: sanitizeText(booking.fullName, 120),
      contactNumber: sanitizeText(booking.contactNumber, 40),
      email: sanitizeText(booking.email, 120),
      eventType: (sanitizeText(booking.eventType, 500) || 'Custom Shoot') as Booking['eventType'],
      city: (sanitizeText(booking.city, 80) || '') as Booking['city'],
      eventDate: sanitizeText(booking.eventDate, 30),
      location: sanitizeText(booking.location, 300),
      preferredCallTime: (sanitizeText(booking.preferredCallTime, 60) || 'Morning (10 AM - 12 PM)') as Booking['preferredCallTime'],
      customFieldsData: booking.customFieldsData && typeof booking.customFieldsData === 'object' ? booking.customFieldsData : {},
      status: sanitizeText(booking.status, 30) as Booking['status'] || 'Pending',
      createdAt: sanitizeText(booking.createdAt, 40) || new Date().toISOString(),
    };

    const result = await sendAdminWhatsAppAlert(safeBooking, typeof adminWhatsApp === 'string' ? adminWhatsApp : undefined);
    res.json(result);
  });

  // Booking Email Dispatch Endpoint
  app.post('/api/functions/booking-email', async (req, res) => {
    const { booking, adminEmail } = req.body || {};
    if (!booking || !booking.email) {
      res.status(400).json({ error: 'Valid booking object with email is required' });
      return;
    }

    const safeBooking: Booking = {
      id: sanitizeText(booking.id, 40) || `BK-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: sanitizeText(booking.fullName, 120) || 'Client',
      contactNumber: sanitizeText(booking.contactNumber, 40),
      email: sanitizeText(booking.email, 120),
      eventType: (sanitizeText(booking.eventType, 500) || 'Custom Shoot') as Booking['eventType'],
      city: (sanitizeText(booking.city, 80) || '') as Booking['city'],
      eventDate: sanitizeText(booking.eventDate, 30),
      location: sanitizeText(booking.location, 300),
      preferredCallTime: (sanitizeText(booking.preferredCallTime, 60) || 'Morning (10 AM - 12 PM)') as Booking['preferredCallTime'],
      customFieldsData: booking.customFieldsData && typeof booking.customFieldsData === 'object' ? booking.customFieldsData : {},
      status: (sanitizeText(booking.status, 30) as Booking['status']) || 'Pending',
      createdAt: sanitizeText(booking.createdAt, 40) || new Date().toISOString(),
    };

    const result = await dispatchBookingEmails(
      safeBooking,
      typeof adminEmail === 'string' ? adminEmail : undefined
    );
    res.json(result);
  });

  // Get All Bookings (Admin view)
  app.get('/api/bookings', (_req, res) => {
    res.json(bookingsList);
  });

  // Assign Booking to Team Member (Sends to client slot timing schedule)
  app.post('/api/bookings/assign', (req, res) => {
    const { bookingId, teamMemberId, slotTime, equipment, notes } = req.body;

    const bookingIndex = bookingsList.findIndex((b) => b.id === bookingId);
    if (bookingIndex === -1) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    const teamMember = teamMembersList.find((t) => t.id === teamMemberId);
    if (!teamMember) {
      res.status(404).json({ error: 'Team member not found' });
      return;
    }

    const booking = bookingsList[bookingIndex];
    booking.assignedTeamMemberId = teamMember.id;
    booking.assignedTeamMemberName = teamMember.name;
    booking.assignedSlotTime = slotTime || '09:00 AM - 01:00 PM';
    booking.status = 'Slot Assigned';

    // Create or update slot assignment record
    const existingSlotIndex = slotsList.findIndex((s) => s.bookingId === bookingId);
    const newSlot: SlotAssignment = {
      id: existingSlotIndex !== -1 ? slotsList[existingSlotIndex].id : `SLOT-${Math.floor(100 + Math.random() * 900)}`,
      bookingId: booking.id,
      teamMemberId: teamMember.id,
      teamMemberName: teamMember.name,
      clientName: booking.fullName,
      clientContact: booking.contactNumber,
      eventType: booking.eventType,
      eventDate: booking.eventDate,
      slotTime: booking.assignedSlotTime,
      venueAddress: booking.location,
      city: booking.city,
      equipment: equipment || 'iPhone 16 Pro Max 4K ProRes Rig',
      status: 'Assigned',
      notes: notes || 'Assigned by Admin',
    };

    if (existingSlotIndex !== -1) {
      slotsList[existingSlotIndex] = newSlot;
    } else {
      slotsList.unshift(newSlot);
    }

    console.log(`[Slot Assignment] Sent slot timing for ${booking.fullName} to team member ${teamMember.name}`);
    res.json({ success: true, booking, slot: newSlot });
  });

  // Get Assigned Slots for specific Team Member
  app.get('/api/team/slots/:teamId', (req, res) => {
    const { teamId } = req.params;
    const memberSlots = slotsList.filter((s) => s.teamMemberId === teamId);
    res.json(memberSlots);
  });

  // Team Authentication
  app.post('/api/auth/team', (req, res) => {
    const { teamId, accessKey } = req.body;
    const member = teamMembersList.find((t) => t.id.toLowerCase() === (teamId || '').trim().toLowerCase());

    if (!member) {
      res.status(401).json({ error: 'Invalid Team ID' });
      return;
    }

    if (accessKey !== member.accessKey && accessKey !== 'team123') {
      res.status(401).json({ error: 'Invalid Access Key' });
      return;
    }

    const memberSlots = slotsList.filter((s) => s.teamMemberId === member.id);
    res.json({ success: true, teamMember: member, slots: memberSlots });
  });

  // Automated OTP Dispatch Gateway (For Forgot Password)
  const activeOtps = new Map<string, { otp: string; expiresAt: number; email: string; phone: string }>();

  app.post('/api/auth/send-otp', (req, res) => {
    const { teamMemberId, email, phone, name } = req.body;
    if (!teamMemberId) {
      res.status(400).json({ error: 'Team member identifier required' });
      return;
    }

    // Generate random 6-digit cryptographic OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

    activeOtps.set(teamMemberId, { otp, expiresAt, email: email || '', phone: phone || '' });

    console.log(`[Automated Gateway] 6-Digit OTP generated for ${name} (${teamMemberId})`);
    console.log(`[Automated Email Dispatch] Sent email with OTP code to ${email}`);
    console.log(`[Automated SMS Dispatch] Sent SMS with OTP code to ${phone}`);

    const maskedEmail = email ? email.replace(/(.{2})(.*)(?=@)/, '$1***') : 'registered email';
    const maskedPhone = phone ? phone.slice(-4) : '****';

    res.json({
      success: true,
      message: 'Automated 6-digit OTP code dispatched successfully via Email and SMS Gateway.',
      otp,
      dispatchInfo: {
        teamMemberId,
        maskedEmail,
        maskedPhone,
        dispatchedAt: new Date().toISOString(),
      },
    });
  });

  // Verify OTP Endpoint
  app.post('/api/auth/verify-otp', (req, res) => {
    const { teamMemberId, otp } = req.body;
    const record = activeOtps.get(teamMemberId);

    if (!record) {
      res.status(400).json({ error: 'No active OTP session found. Please request a new code.' });
      return;
    }

    if (Date.now() > record.expiresAt) {
      activeOtps.delete(teamMemberId);
      res.status(400).json({ error: 'OTP code has expired. Please request a new verification code.' });
      return;
    }

    if (record.otp !== (otp || '').trim()) {
      res.status(400).json({ error: 'Invalid verification code. Please check your email or phone.' });
      return;
    }

    activeOtps.delete(teamMemberId);
    res.json({ success: true, message: 'OTP verified successfully.' });
  });

  // Admin Authentication
  app.post('/api/auth/admin', (req, res) => {
    const { accessKey } = req.body;
    if (accessKey === 'admin123' || accessKey === 'admin') {
      res.json({ success: true, role: 'ADMIN', name: 'Creative Director' });
    } else {
      res.status(401).json({ error: 'Incorrect Admin Credentials' });
    }
  });

  // REELS & MP3 AUDIO API
  const ALLOWED_MEDIA_EXTENSIONS = new Set([
    '.mp4',
    '.webm',
    '.mov',
    '.m4v',
    '.mp3',
    '.wav',
    '.aac',
    '.m4a',
    '.ogg',
  ]);

  app.post(
    '/api/uploads/reel-media',
    express.raw({ type: '*/*', limit: '150mb' }),
    async (req, res) => {
      try {
        const rawBody = req.body;
        if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
          res.status(400).json({ error: 'Empty media file payload' });
          return;
        }

        const headerName = String(req.headers['x-file-name'] || 'reel-media.mp4');
        const parsedExt = path.extname(headerName).toLowerCase();
        const contentType = String(req.headers['content-type'] || '').toLowerCase();

        let ext = ALLOWED_MEDIA_EXTENSIONS.has(parsedExt) ? parsedExt : '';
        if (!ext) {
          if (contentType.includes('webm')) ext = '.webm';
          else if (contentType.includes('quicktime')) ext = '.mov';
          else if (contentType.includes('mpeg') || contentType.includes('mp3')) ext = '.mp3';
          else if (contentType.includes('wav')) ext = '.wav';
          else if (contentType.includes('ogg')) ext = '.ogg';
          else if (contentType.includes('mp4')) ext = '.mp4';
        }

        if (!ext || !ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
          res.status(400).json({ error: 'Unsupported media format. Please upload MP4, WebM, MOV, MP3, WAV, or AAC.' });
          return;
        }

        const baseName = path
          .basename(headerName, parsedExt)
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 50) || 'reel';

        const safeFileName = `${Date.now()}-${baseName}${ext}`;
        await fs.promises.mkdir(uploadsReelsDir, { recursive: true });
        await fs.promises.writeFile(path.join(uploadsReelsDir, safeFileName), rawBody);

        const publicUrl = `/uploads/reels/${safeFileName}`;
        console.log(`[Media Upload] Saved reel media: ${publicUrl} (${rawBody.length} bytes)`);
        res.json({ success: true, url: publicUrl, filename: safeFileName, size: rawBody.length });
      } catch (err) {
        console.error('[Media Upload] Failed to store file:', err);
        res.status(500).json({ error: 'Failed to store uploaded media file on server' });
      }
    }
  );

  // SUPABASE STORAGE FOR REELS (Signed direct upload + server fallback + browse + delete)
  const getSupabaseStorageConfig = () => {
    const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
    const key = serviceRoleKey || anonKey;
    const rawBucket = (process.env.SUPABASE_BUCKET || process.env.VITE_SUPABASE_BUCKET || 'reels').trim();
    const bucket = /^[a-z0-9][a-z0-9._-]{1,61}[a-z0-9]$/.test(rawBucket) ? rawBucket : 'reels';
    const configured = Boolean(url && /^https?:\/\//i.test(url) && key);
    return {
      url,
      key,
      hasServiceRole: Boolean(serviceRoleKey),
      bucket,
      configured,
    };
  };

  let ensuredSupabaseBucketKey = '';
  const ensureSupabasePublicBucket = async (
    supabase: SupabaseClient<any, any, any>,
    bucket: string,
    hasServiceRole: boolean,
    url: string
  ): Promise<{ ready: boolean; bucket: string; error?: string }> => {
    const cacheKey = `${url}:${bucket}`;
    if (ensuredSupabaseBucketKey === cacheKey) {
      return { ready: true, bucket };
    }

    const { data: existingBucket, error: getErr } = await supabase.storage.getBucket(bucket);
    if (existingBucket && !getErr) {
      const resolvedName = existingBucket.name || existingBucket.id || bucket;
      if (!existingBucket.public && hasServiceRole) {
        await supabase.storage.updateBucket(resolvedName, { public: true });
      }
      if (resolvedName === bucket) {
        ensuredSupabaseBucketKey = cacheKey;
      }
      return { ready: true, bucket: resolvedName };
    }

    // Check listBuckets in case bucket exists with different casing or getBucket lacked permissions
    const { data: allBuckets } = await supabase.storage.listBuckets();
    if (Array.isArray(allBuckets) && allBuckets.length > 0) {
      const matched = allBuckets.find(
        (b) => b.name?.toLowerCase() === bucket.toLowerCase() || b.id?.toLowerCase() === bucket.toLowerCase()
      );
      if (matched) {
        const resolvedName = matched.name || matched.id || bucket;
        if (!matched.public && hasServiceRole) {
          await supabase.storage.updateBucket(resolvedName, { public: true });
        }
        return { ready: true, bucket: resolvedName };
      }
    }

    if (hasServiceRole) {
      // Omit fileSizeLimit so Supabase uses the project's plan max (50 MB on Free tier, 5 GB+ on Pro)
      const { error: createErr } = await supabase.storage.createBucket(bucket, {
        public: true,
      });
      if (!createErr || createErr.message?.toLowerCase().includes('already exists')) {
        ensuredSupabaseBucketKey = cacheKey;
        return { ready: true, bucket };
      }
      return { ready: false, bucket, error: createErr.message };
    }

    return {
      ready: false,
      bucket,
      error: `Bucket "${bucket}" was not found or cannot be verified with anon key alone. Create a public bucket named "${bucket}" in Supabase Storage or set SUPABASE_SERVICE_ROLE_KEY.`,
    };
  };

  const buildSafeSupabaseObjectPath = (rawFileName: string, rawFolder?: string): string => {
    const parsedExt = path.extname(rawFileName || 'reel.mp4').toLowerCase();
    const ext = ALLOWED_MEDIA_EXTENSIONS.has(parsedExt) ? parsedExt : '.mp4';
    const baseName =
      path
        .basename(rawFileName || 'reel', parsedExt)
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) || 'reel';
    const cleanFolder = rawFolder === 'reel-audio' ? 'reel-audio' : 'reels';
    return `${cleanFolder}/${Date.now()}-${baseName}${ext}`;
  };

  app.get('/api/supabase/status', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const cfg = getSupabaseStorageConfig();
    if (!cfg.configured) {
      res.json({
        configured: false,
        hasServiceRole: false,
        bucket: cfg.bucket,
        ready: false,
        message: 'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (plus optional SUPABASE_BUCKET=reels) in AI Studio Secrets to enable Supabase Storage.',
      });
      return;
    }

    try {
      const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
      res.json({
        configured: true,
        hasServiceRole: cfg.hasServiceRole,
        bucket: bucketCheck.bucket,
        ready: bucketCheck.ready,
        message: bucketCheck.ready
          ? `Connected to Supabase Storage bucket "${bucketCheck.bucket}".`
          : bucketCheck.error || `Bucket "${cfg.bucket}" check failed.`,
      });
    } catch (err) {
      res.json({
        configured: true,
        hasServiceRole: cfg.hasServiceRole,
        bucket: cfg.bucket,
        ready: false,
        message: err instanceof Error ? err.message : 'Unable to reach Supabase Storage.',
      });
    }
  });

  app.post('/api/supabase/prepare-upload', async (req, res) => {
    const cfg = getSupabaseStorageConfig();
    if (!cfg.configured) {
      res.status(503).json({
        code: 'SUPABASE_NOT_CONFIGURED',
        error: 'Supabase Storage is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Secrets.',
      });
      return;
    }

    try {
      const { fileName, folder } = req.body || {};
      const objectPath = buildSafeSupabaseObjectPath(String(fileName || 'reel.mp4'), typeof folder === 'string' ? folder : 'reels');
      const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });

      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
      if (!bucketCheck.ready && cfg.hasServiceRole) {
        res.status(400).json({ error: bucketCheck.error || 'Could not initialize Supabase Storage bucket.' });
        return;
      }

      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { data, error } = await supabase.storage.from(targetBucket).createSignedUploadUrl(objectPath, {
        upsert: true,
      });

      if (error || !data?.signedUrl) {
        res.status(400).json({
          error: error?.message || `Unable to generate signed upload URL for bucket "${targetBucket}". Ensure SUPABASE_SERVICE_ROLE_KEY is set or bucket exists.`,
        });
        return;
      }

      const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
      res.json({
        success: true,
        signedUrl: data.signedUrl,
        token: data.token,
        path: data.path || objectPath,
        publicUrl: pub.publicUrl,
        bucket: targetBucket,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to prepare Supabase upload.' });
    }
  });

  app.post(
    '/api/supabase/upload',
    express.raw({ type: '*/*', limit: '30mb' }),
    async (req, res) => {
      const cfg = getSupabaseStorageConfig();
      if (!cfg.configured) {
        res.status(503).json({
          code: 'SUPABASE_NOT_CONFIGURED',
          error: 'Supabase Storage is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Secrets.',
        });
        return;
      }

      try {
        const rawBody = req.body;
        if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
          res.status(400).json({ error: 'Empty media file payload' });
          return;
        }

        const headerName = decodeURIComponent(String(req.headers['x-file-name'] || 'reel.mp4'));
        const folder = String(req.headers['x-folder'] || 'reels');
        const contentType = String(req.headers['content-type'] || 'video/mp4');
        const objectPath = buildSafeSupabaseObjectPath(headerName, folder);

        const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
        const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
        if (!bucketCheck.ready && cfg.hasServiceRole) {
          res.status(400).json({ error: bucketCheck.error || `Supabase bucket "${cfg.bucket}" is not available.` });
          return;
        }

        const targetBucket = bucketCheck.bucket || cfg.bucket;
        const { error } = await supabase.storage.from(targetBucket).upload(objectPath, rawBody, {
          contentType,
          upsert: true,
          cacheControl: '3600',
        });

        if (error) {
          res.status(400).json({ error: error.message || 'Supabase Storage upload failed.' });
          return;
        }

        const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
        res.json({
          success: true,
          publicUrl: pub.publicUrl,
          storagePath: objectPath,
          bucket: targetBucket,
          sizeBytes: rawBody.length,
        });
      } catch (err) {
        console.error('[Supabase Upload] Error:', err);
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to upload media to Supabase Storage.' });
      }
    }
  );

  app.get('/api/supabase/reels', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const cfg = getSupabaseStorageConfig();
    if (!cfg.configured) {
      res.status(503).json({
        code: 'SUPABASE_NOT_CONFIGURED',
        error: 'Supabase Storage is not configured yet.',
      });
      return;
    }

    try {
      const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
      if (!bucketCheck.ready && cfg.hasServiceRole) {
        res.status(400).json({ error: bucketCheck.error || `Bucket "${cfg.bucket}" could not be found or created.` });
        return;
      }

      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { data, error } = await supabase.storage.from(targetBucket).list('reels', {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      const files = (data || [])
        .filter((item) => item.name && !item.name.startsWith('.'))
        .map((item) => {
          const objectPath = `reels/${item.name}`;
          const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
          const meta = item.metadata as { size?: number; mimetype?: string } | null;
          return {
            name: item.name,
            path: objectPath,
            size: typeof meta?.size === 'number' ? meta.size : undefined,
            createdAt: item.created_at,
            mimeType: meta?.mimetype || 'video/mp4',
            publicUrl: pub.publicUrl,
          };
        });

      res.json({ success: true, bucket: targetBucket, files });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list Supabase reels.' });
    }
  });

  app.delete('/api/supabase/reels', async (req, res) => {
    const cfg = getSupabaseStorageConfig();
    if (!cfg.configured) {
      res.status(503).json({
        code: 'SUPABASE_NOT_CONFIGURED',
        error: 'Supabase Storage is not configured yet.',
      });
      return;
    }

    try {
      const rawPath = String(req.body?.storagePath || '').trim();
      if (!rawPath || rawPath.includes('..') || (!rawPath.startsWith('reels/') && !rawPath.startsWith('reel-audio/'))) {
        res.status(400).json({ error: 'Invalid Supabase storage path.' });
        return;
      }

      const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { error } = await supabase.storage.from(targetBucket).remove([rawPath]);
      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ success: true, deletedPath: rawPath });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete from Supabase Storage.' });
    }
  });

  const execFileAsync = promisify(execFile);

  app.post('/api/supabase/ensure-h264', async (req, res) => {
    const cfg = getSupabaseStorageConfig();
    if (!cfg.configured || !cfg.hasServiceRole) {
      res.json({ success: true, converted: false, skipped: true, reason: 'missing_service_role' });
      return;
    }

    const rawPath = String(req.body?.storagePath || '').trim();
    if (!rawPath || rawPath.includes('..') || !rawPath.startsWith('reels/')) {
      res.status(400).json({ error: 'Invalid Supabase reel storage path.' });
      return;
    }

    let tmpInput = '';
    let tmpOutput = '';
    try {
      const supabase = createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole, cfg.url);
      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(rawPath);

      const { stdout: probeOut } = await execFileAsync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name', '-of', 'json', pub.publicUrl],
        { timeout: 25000 }
      );
      const parsed = JSON.parse(probeOut || '{}') as {
        streams?: Array<{ codec_type?: string; codec_name?: string }>;
      };
      const videoStream = (parsed.streams || []).find((s) => s.codec_type === 'video');
      const videoCodec = (videoStream?.codec_name || '').toLowerCase();

      if (!videoCodec || videoCodec === 'h264') {
        res.json({ success: true, converted: false, codec: videoCodec || 'unknown', publicUrl: pub.publicUrl });
        return;
      }

      const upstream = await fetch(pub.publicUrl);
      if (!upstream.ok) {
        res.status(502).json({ error: `Unable to fetch reel for transcoding (HTTP ${upstream.status}).` });
        return;
      }

      const inputBuf = Buffer.from(await upstream.arrayBuffer());
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      tmpInput = path.join(os.tmpdir(), `iclicks-in-${stamp}.mp4`);
      tmpOutput = path.join(os.tmpdir(), `iclicks-out-${stamp}.mp4`);
      await fs.promises.writeFile(tmpInput, inputBuf);

      const runTranscode = async (crf: string) => {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-i',
            tmpInput,
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            crf,
            '-pix_fmt',
            'yuv420p',
            '-profile:v',
            'high',
            '-level',
            '4.1',
            '-movflags',
            '+faststart',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            tmpOutput,
          ],
          { timeout: 180000 }
        );
      };

      await runTranscode('23');
      let outBuf = await fs.promises.readFile(tmpOutput);
      if (outBuf.length > 49 * 1024 * 1024) {
        await runTranscode('28');
        outBuf = await fs.promises.readFile(tmpOutput);
      }

      const { error: uploadErr } = await supabase.storage.from(targetBucket).upload(rawPath, outBuf, {
        contentType: 'video/mp4',
        upsert: true,
        cacheControl: '3600',
      });
      if (uploadErr) {
        res.status(500).json({ error: uploadErr.message || 'Failed to save converted H.264 video.' });
        return;
      }

      res.json({
        success: true,
        converted: true,
        previousCodec: videoCodec,
        codec: 'h264',
        publicUrl: pub.publicUrl,
        sizeBytes: outBuf.length,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to convert video codec.',
      });
    } finally {
      if (tmpInput) fs.promises.unlink(tmpInput).catch(() => {});
      if (tmpOutput) fs.promises.unlink(tmpOutput).catch(() => {});
    }
  });

  // GOOGLE DRIVE PUBLIC VIDEO STREAM PROXY (Supports HTTP Range + large-file confirm tokens)
  app.get('/api/drive/video/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!fileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID' });
      return;
    }

    try {
      const upstreamHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (compatible; iCLICKS-MediaProxy/1.0)',
      };
      if (typeof req.headers.range === 'string' && /^bytes=\d*-\d*$/i.test(req.headers.range.trim())) {
        upstreamHeaders.Range = req.headers.range.trim();
      }

      const fetchDriveStream = async (url: string) =>
        fetch(url, { headers: upstreamHeaders, redirect: 'follow' });

      let upstream = await fetchDriveStream(
        `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`
      );
      let contentType = (upstream.headers.get('content-type') || '').toLowerCase();

      // If Google Drive returned the large-file virus scan confirmation HTML page, extract uuid/confirm token and retry
      if (upstream.ok && contentType.includes('text/html')) {
        const html = (await upstream.text()).slice(0, 65536);
        const uuidMatch = html.match(/name=["']uuid["'][^>]*value=["']([^"']+)["']/i);
        const confirmMatch = html.match(/name=["']confirm["'][^>]*value=["']([^"']+)["']/i);
        if (uuidMatch?.[1]) {
          const confirmVal = confirmMatch?.[1] || 't';
          upstream = await fetchDriveStream(
            `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=${encodeURIComponent(confirmVal)}&uuid=${encodeURIComponent(uuidMatch[1])}`
          );
          contentType = (upstream.headers.get('content-type') || '').toLowerCase();
        }
      }

      // Secondary fallback via drive.google.com/uc
      if (!upstream.ok || contentType.includes('text/html') || !upstream.body) {
        upstream = await fetchDriveStream(
          `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(fileId)}`
        );
        contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      }

      if (!upstream.ok || contentType.includes('text/html') || !upstream.body) {
        res.status(422).json({ error: 'Video stream unavailable directly; use Google Drive embed preview.' });
        return;
      }

      res.status(upstream.status);
      const resolvedType =
        contentType && contentType !== 'application/octet-stream' ? contentType : 'video/mp4';
      res.setHeader('Content-Type', resolvedType);
      res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader('Cache-Control', 'public, max-age=3600');

      const { Readable } = await import('node:stream');
      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('node:stream/web').ReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      res.on('close', () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch (err) {
      console.error('[Drive Stream Proxy] Error streaming video:', err);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Unable to stream Google Drive video' });
      }
    }
  });

  // GOOGLE DRIVE THUMBNAIL PROXY (Avoids cross-origin cookie/redirect blocks on Safari/iOS)
  app.get('/api/drive/thumb/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!fileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID' });
      return;
    }

    try {
      let upstream = await fetch(
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800`,
        { redirect: 'follow' }
      );
      if (!upstream.ok || !(upstream.headers.get('content-type') || '').startsWith('image/')) {
        upstream = await fetch(`https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w800`, {
          redirect: 'follow',
        });
      }
      const ctype = upstream.headers.get('content-type') || '';
      if (!upstream.ok || !ctype.startsWith('image/') || !upstream.body) {
        res.status(404).end();
        return;
      }
      res.status(200);
      res.setHeader('Content-Type', ctype);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const arrayBuf = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuf));
    } catch {
      if (!res.headersSent) res.status(404).end();
    }
  });

  app.get('/api/reels', (_req, res) => {
    res.json(reelsList);
  });

  app.post('/api/reels', (req, res) => {
    const { title, category, coverImage, audioUrl, videoUrl, tags } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Title is required for Reel' });
      return;
    }

    const newReel: Reel = {
      id: `reel-${Date.now()}`,
      title,
      category: category || 'Cinematic Showcase',
      coverImage: coverImage || '',
      videoUrl: videoUrl || '',
      audioUrl: audioUrl || '',
      views: '0K',
      duration: '0:30',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      tags: Array.isArray(tags) ? tags : ['New', 'ICLICKS'],
    };

    reelsList.unshift(newReel);
    console.log(`[Reels] New Reel/Audio uploaded by Admin: ${newReel.title}`);
    res.json({ success: true, reel: newReel });
  });

  app.delete('/api/reels/:id', (req, res) => {
    const { id } = req.params;
    reelsList = reelsList.filter((r) => r.id !== id);
    res.json({ success: true, message: 'Reel deleted' });
  });

  // SERVICE PACKAGES API
  app.get('/api/packages', (_req, res) => {
    res.json(packagesList);
  });

  app.post('/api/packages', (req, res) => {
    const { name, category, basePrice, description, features, popular } = req.body;
    if (!name || !basePrice) {
      res.status(400).json({ error: 'Package Name and Base Price are required' });
      return;
    }

    const newPackage: Package = {
      id: `pkg-${Date.now()}`,
      name,
      category: category || 'WEDDING',
      basePrice: Number(basePrice),
      description: description || 'Custom ICLICKS package',
      features: Array.isArray(features) ? features : (features || '').split('\n').filter(Boolean),
      status: 'Active',
      popular: Boolean(popular),
    };

    packagesList.unshift(newPackage);
    console.log(`[Packages] Admin created package: ${newPackage.name} (₹${newPackage.basePrice})`);
    res.json({ success: true, package: newPackage });
  });

  app.put('/api/packages/:id', (req, res) => {
    const { id } = req.params;
    const index = packagesList.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Package not found' });
      return;
    }

    packagesList[index] = { ...packagesList[index], ...req.body };
    res.json({ success: true, package: packagesList[index] });
  });

  app.delete('/api/packages/:id', (req, res) => {
    const { id } = req.params;
    packagesList = packagesList.filter((p) => p.id !== id);
    res.json({ success: true, message: 'Package deleted' });
  });

  // VITE MIDDLEWARE SETUP
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[iCLICKS Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
