import {
  createServerSupabaseClient,
  ensureSupabasePublicBucket,
  getSupabaseStorageConfig,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../_supabaseHelper';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const cfg = getSupabaseStorageConfig();
  if (!cfg.configured) {
    sendJson(res, 200, {
      configured: false,
      hasServiceRole: false,
      bucket: cfg.bucket,
      ready: false,
      message:
        'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your hosting Environment Variables (AI Studio Secrets or Vercel Project Settings -> Environment Variables).',
    });
    return;
  }

  try {
    const supabase = createServerSupabaseClient(cfg.url, cfg.key);
    const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole);
    sendJson(res, 200, {
      configured: true,
      hasServiceRole: cfg.hasServiceRole,
      bucket: bucketCheck.bucket,
      ready: bucketCheck.ready,
      message: bucketCheck.ready
        ? `Connected to Supabase Storage bucket "${bucketCheck.bucket}".`
        : bucketCheck.error || `Bucket "${cfg.bucket}" check failed.`,
    });
  } catch (err) {
    sendJson(res, 200, {
      configured: true,
      hasServiceRole: cfg.hasServiceRole,
      bucket: cfg.bucket,
      ready: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase Storage.',
    });
  }
}
