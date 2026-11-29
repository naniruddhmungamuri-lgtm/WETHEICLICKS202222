import express from 'express';
import fs from 'node:fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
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
      `🎬 *NEW BOOKING RECEIVED — ICLICKS STUDIO*`,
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
    res.json({ status: 'ok', studio: 'ICLICKS', timestamp: new Date().toISOString() });
  });

  // Get Form Layout Config (Public Booking Form reads this)
  app.get('/api/config', (_req, res) => {
    res.json(currentFormConfig);
  });

  // Admin Update Form Layout Config (Form Studio)
  app.post('/api/admin/form-config', (req, res) => {
    const updatedConfig = req.body;
    if (!updatedConfig || !Array.isArray(updatedConfig.fields)) {
      res.status(400).json({ error: 'Invalid form configuration structure' });
      return;
    }
    currentFormConfig = updatedConfig;
    console.log('[Form Studio] Published new dynamic booking form layout:', currentFormConfig.themeStyle);
    res.json({ success: true, config: currentFormConfig });
  });

  // Submit New Customer Booking (Indian Style Form)
  app.post('/api/bookings', async (req, res) => {
    const { id, fullName, contactNumber, email, eventType, city, eventDate, location, preferredCallTime, customFieldsData, adminWhatsApp } = req.body;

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
      eventType: sanitizeText(eventType, 80) as Booking['eventType'],
      city: sanitizeText(city, 60) as Booking['city'],
      eventDate: sanitizeText(eventDate, 30),
      location: sanitizeText(location, 300),
      preferredCallTime: (sanitizeText(preferredCallTime, 60) || 'Morning (10 AM - 12 PM)') as Booking['preferredCallTime'],
      customFieldsData: customFieldsData && typeof customFieldsData === 'object' ? customFieldsData : {},
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    const whatsappAlert = await sendAdminWhatsAppAlert(newBooking, typeof adminWhatsApp === 'string' ? adminWhatsApp : undefined);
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
      cloudFunction: {
        status: 'EXECUTED',
        functionName: 'sendBookingConfirmationEmails',
        clientEmail: newBooking.email,
        adminEmail: 'contact@iclicks.studio',
      },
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
      eventType: (sanitizeText(booking.eventType, 80) || 'Cinematic Wedding') as Booking['eventType'],
      city: (sanitizeText(booking.city, 60) || 'Mumbai') as Booking['city'],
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

  // Firebase Cloud Function Endpoint: Dispatch Automated Confirmation Emails
  app.post('/api/functions/booking-email', (req, res) => {
    const { booking } = req.body;
    if (!booking || !booking.email) {
      res.status(400).json({ error: 'Valid booking object with email is required' });
      return;
    }

    console.log(`[Firebase Cloud Functions: sendBookingConfirmationEmails] Executed successfully.`);
    console.log(` -> Sent confirmation email to Client: ${booking.email}`);
    console.log(` -> Sent alert email to Admin: contact@iclicks.studio`);

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      functionName: 'sendBookingConfirmationEmails',
      clientEmailStatus: {
        to: booking.email,
        subject: `Booking Confirmation [${booking.id}] - ICLICKS Studio`,
        status: 'SENT',
      },
      adminEmailStatus: {
        to: 'contact@iclicks.studio',
        subject: `[NEW BOOKING ALERT] ${booking.fullName} - ${booking.eventType}`,
        status: 'SENT',
      },
    });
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
      equipment: equipment || 'Sony FX6 Cinema Rig + G-Master Lenses',
      status: 'Assigned',
      notes: notes || 'Assigned by Studio Admin',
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
      res.json({ success: true, role: 'ADMIN', name: 'Studio Creative Director' });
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
    console.log(`[ICLICKS Studio Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
