import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type ServerlessReq = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[]>;
};

export type ServerlessRes = ServerResponse & {
  status?: (code: number) => ServerlessRes;
  json?: (payload: unknown) => void;
};

const ALLOWED_MEDIA_EXTENSIONS = new Set([
  '.mp4',
  '.mov',
  '.webm',
  '.m4v',
  '.mp3',
  '.wav',
  '.m4a',
  '.aac',
  '.ogg',
]);

export function getSupabaseStorageConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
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
}

export function createServerSupabaseClient(url: string, key: string): SupabaseClient<any, any, any> {
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function ensureSupabasePublicBucket(
  supabase: SupabaseClient<any, any, any>,
  bucket: string,
  hasServiceRole: boolean
): Promise<{ ready: boolean; bucket: string; error?: string }> {
  const { data: existingBucket, error: getErr } = await supabase.storage.getBucket(bucket);
  if (existingBucket && !getErr) {
    const resolvedName = existingBucket.name || existingBucket.id || bucket;
    if (!existingBucket.public && hasServiceRole) {
      await supabase.storage.updateBucket(resolvedName, { public: true });
    }
    return { ready: true, bucket: resolvedName };
  }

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
    const { error: createErr } = await supabase.storage.createBucket(bucket, {
      public: true,
    });
    if (!createErr || createErr.message?.toLowerCase().includes('already exists')) {
      return { ready: true, bucket };
    }
    return { ready: false, bucket, error: createErr.message };
  }

  return {
    ready: false,
    bucket,
    error: `Bucket "${bucket}" was not found or cannot be verified with anon key alone. Create a public bucket named "${bucket}" in Supabase Storage or set SUPABASE_SERVICE_ROLE_KEY.`,
  };
}

export function buildSafeSupabaseObjectPath(rawFileName: string, rawFolder?: string): string {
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
}

export function sendJson(res: ServerlessRes, statusCode: number, payload: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req: ServerlessReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function readRawBuffer(req: ServerlessReq, maxBytes = 30 * 1024 * 1024): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}
