import { Booking, ClientReview, Package, SlotAssignment, TeamMember } from '../types';
import { clearCachedDriveToken } from './googleDrive';

export interface SheetsSyncResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  syncedAt: string;
  counts: {
    bookings: number;
    slots: number;
    packages: number;
    teamMembers: number;
    clientReviews: number;
  };
}

interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
  }>;
}

const REQUIRED_TABS = ['Bookings', 'Assigned Slots', 'Packages', 'Crew & Reviews'] as const;
const DEFAULT_SHEET_TITLE = 'iCLICKS Bookings & Data';

export function extractSpreadsheetId(rawInput?: string): string | null {
  if (!rawInput) return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

async function sheetsFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    clearCachedDriveToken();
    throw new Error('SHEETS_AUTH_EXPIRED');
  }

  return res;
}

export async function findAppBookingsSpreadsheet(
  accessToken: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string } | null> {
  const q = encodeURIComponent(
    `name='${DEFAULT_SHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    clearCachedDriveToken();
    throw new Error('SHEETS_AUTH_EXPIRED');
  }

  if (!res.ok) return null;
  const data = await res.json();
  const file = data?.files?.[0];
  if (!file?.id) return null;

  return {
    spreadsheetId: file.id as string,
    spreadsheetUrl:
      (file.webViewLink as string) || `https://docs.google.com/spreadsheets/d/${file.id}/edit`,
  };
}

export async function createAppBookingsSpreadsheet(
  accessToken: string,
  title = DEFAULT_SHEET_TITLE
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const res = await sheetsFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: REQUIRED_TABS.map((sheetTitle) => ({
        properties: { title: sheetTitle, gridProperties: { frozenRowCount: 1 } },
      })),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Could not create Google Sheet (${res.status}): ${errText || 'Check permissions'}`);
  }

  const created = (await res.json()) as SpreadsheetMetadata;
  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
  };
}

async function ensureRequiredTabs(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMetadata> {
  const metaRes = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,sheets.properties(sheetId,title)`,
    accessToken
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text().catch(() => '');
    throw new Error(`Unable to inspect Google Sheet (${metaRes.status}): ${errText || 'Verify access permissions'}`);
  }

  let metadata = (await metaRes.json()) as SpreadsheetMetadata;
  const existingTitles = new Set(
    (metadata.sheets || []).map((s) => s.properties?.title).filter(Boolean) as string[]
  );
  const missingTabs = REQUIRED_TABS.filter((tab) => !existingTitles.has(tab));

  if (missingTabs.length > 0) {
    const addRes = await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((tabTitle) => ({
            addSheet: {
              properties: { title: tabTitle, gridProperties: { frozenRowCount: 1 } },
            },
          })),
        }),
      }
    );

    if (!addRes.ok) {
      const errText = await addRes.text().catch(() => '');
      throw new Error(`Failed adding sheet tabs (${addRes.status}): ${errText}`);
    }

    const refreshed = await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,sheets.properties(sheetId,title)`,
      accessToken
    );
    if (refreshed.ok) {
      metadata = (await refreshed.json()) as SpreadsheetMetadata;
    }
  }

  return metadata;
}

export async function syncAllDataToGoogleSheets(params: {
  accessToken: string;
  spreadsheetId?: string;
  bookings: Booking[];
  slots: SlotAssignment[];
  packages: Package[];
  teamMembers: TeamMember[];
  clientReviews: ClientReview[];
}): Promise<SheetsSyncResult> {
  const { accessToken, bookings, slots, packages, teamMembers, clientReviews } = params;

  let targetId = extractSpreadsheetId(params.spreadsheetId);
  let targetUrl = targetId ? `https://docs.google.com/spreadsheets/d/${targetId}/edit` : '';

  if (!targetId) {
    const existing = await findAppBookingsSpreadsheet(accessToken);
    if (existing) {
      targetId = existing.spreadsheetId;
      targetUrl = existing.spreadsheetUrl;
    } else {
      const created = await createAppBookingsSpreadsheet(accessToken);
      targetId = created.spreadsheetId;
      targetUrl = created.spreadsheetUrl;
    }
  }

  let metadata: SpreadsheetMetadata;
  try {
    metadata = await ensureRequiredTabs(targetId, accessToken);
  } catch (err) {
    if (err instanceof Error && err.message.includes('(404)') && !params.spreadsheetId) {
      const created = await createAppBookingsSpreadsheet(accessToken);
      targetId = created.spreadsheetId;
      targetUrl = created.spreadsheetUrl;
      metadata = await ensureRequiredTabs(targetId, accessToken);
    } else {
      throw err;
    }
  }

  targetUrl = metadata.spreadsheetUrl || targetUrl;

  const bookingRows: Array<Array<string | number>> = [
    [
      'Booking ID',
      'Created At',
      'Full Name',
      'Phone Number',
      'Email',
      'Description of Shoot',
      'City',
      'Event Date',
      'Venue & Location',
      'Preferred Call Time',
      'Status',
      'Assigned Crew',
      'Assigned Slot Time',
      'WhatsApp Alert',
      'Additional Details',
    ],
    ...bookings.map((b) => [
      b.id || '',
      b.createdAt || '',
      b.fullName || '',
      b.contactNumber || '',
      b.email || '',
      b.eventType || '',
      b.city || '',
      b.eventDate || '',
      b.location || '',
      b.preferredCallTime || '',
      b.status || '',
      b.assignedTeamMemberName || '',
      b.assignedSlotTime || '',
      b.whatsappAlertStatus || '',
      b.customFieldsData && Object.keys(b.customFieldsData).length > 0
        ? Object.entries(b.customFieldsData)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ')
        : '',
    ]),
  ];

  const slotRows: Array<Array<string | number>> = [
    [
      'Slot ID',
      'Booking ID',
      'Client Name',
      'Client Contact',
      'Assigned Crew Member',
      'Description of Shoot',
      'Event Date',
      'Slot Time',
      'City',
      'Venue Address',
      'Equipment',
      'Status',
      'Notes',
    ],
    ...slots.map((s) => [
      s.id || '',
      s.bookingId || '',
      s.clientName || '',
      s.clientContact || '',
      s.teamMemberName || '',
      s.eventType || '',
      s.eventDate || '',
      s.slotTime || '',
      s.city || '',
      s.venueAddress || '',
      s.equipment || '',
      s.status || '',
      s.notes || '',
    ]),
  ];

  const packageRows: Array<Array<string | number>> = [
    ['Package ID', 'Package Name', 'Category', 'Base Price (INR)', 'Status', 'Popular', 'Description', 'Features'],
    ...packages.map((p) => [
      p.id || '',
      p.name || '',
      p.category || '',
      p.basePrice ?? 0,
      p.status || '',
      p.popular ? 'Yes' : 'No',
      p.description || '',
      (p.features || []).join(' | '),
    ]),
  ];

  const crewAndReviewRows: Array<Array<string | number>> = [
    ['Record Type', 'ID', 'Name', 'Role / Shoot Type', 'Phone / Rating', 'City / Email', 'Gear / Quote', 'Status'],
    ...teamMembers.map((m) => [
      'Crew Member',
      m.id || '',
      m.name || '',
      m.role || '',
      m.phone || '',
      m.email || '',
      (m.cameraGear || []).join(' | '),
      m.status || 'Active',
    ]),
    ...clientReviews.map((r) => [
      'Client Review',
      r.id || '',
      r.clientName || '',
      r.eventType || '',
      `${r.rating}/5`,
      r.city || '',
      r.quote || '',
      r.isPublished === false ? 'Hidden' : 'Published',
    ]),
  ];

  // Clear existing ranges cleanly before writing fresh synced snapshot
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetId)}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: REQUIRED_TABS.map((tab) => `'${tab}'!A1:Z5000`),
      }),
    }
  );

  const writeRes = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `'Bookings'!A1`, values: bookingRows },
          { range: `'Assigned Slots'!A1`, values: slotRows },
          { range: `'Packages'!A1`, values: packageRows },
          { range: `'Crew & Reviews'!A1`, values: crewAndReviewRows },
        ],
      }),
    }
  );

  if (!writeRes.ok) {
    const errText = await writeRes.text().catch(() => '');
    throw new Error(`Failed writing data to Google Sheets (${writeRes.status}): ${errText}`);
  }

  // Format header rows cleanly across all tabs
  const formatRequests = (metadata.sheets || [])
    .filter((s) => s.properties?.title && REQUIRED_TABS.includes(s.properties.title as typeof REQUIRED_TABS[number]))
    .flatMap((s) => [
      {
        repeatCell: {
          range: { sheetId: s.properties!.sheetId, startRowIndex: 0, endRowIndex: 1 },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.04, green: 0.06, blue: 0.09 },
              textFormat: { bold: true, foregroundColor: { red: 0, green: 0.8, blue: 1 } },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat)',
        },
      },
    ]);

  if (formatRequests.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(targetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests: formatRequests }),
      }
    ).catch(() => {
      // Non-blocking formatting helper
    });
  }

  return {
    spreadsheetId: targetId,
    spreadsheetUrl: targetUrl,
    syncedAt: new Date().toISOString(),
    counts: {
      bookings: bookings.length,
      slots: slots.length,
      packages: packages.length,
      teamMembers: teamMembers.length,
      clientReviews: clientReviews.length,
    },
  };
}
