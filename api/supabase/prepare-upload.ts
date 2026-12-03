import {
  buildSafeSupabaseObjectPath,
  createServerSupabaseClient,
  ensureSupabasePublicBucket,
  getSupabaseStorageConfig,
  readJsonBody,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../_supabaseHelper';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const cfg = getSupabaseStorageConfig();
  if (!cfg.configured) {
    sendJson(res, 503, {
      code: 'SUPABASE_NOT_CONFIGURED',
      error:
        'Supabase Storage is not configured on this host yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Environment Variables.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const objectPath = buildSafeSupabaseObjectPath(
      String(body.fileName || 'reel.mp4'),
      typeof body.folder === 'string' ? body.folder : 'reels'
    );
    const supabase = createServerSupabaseClient(cfg.url, cfg.key);
    const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole);
    if (!bucketCheck.ready && cfg.hasServiceRole) {
      sendJson(res, 400, { error: bucketCheck.error || 'Could not initialize Supabase Storage bucket.' });
      return;
    }

    const targetBucket = bucketCheck.bucket || cfg.bucket;
    const { data, error } = await supabase.storage.from(targetBucket).createSignedUploadUrl(objectPath, {
      upsert: true,
    });

    if (error || !data?.signedUrl) {
      sendJson(res, 400, {
        error:
          error?.message ||
          `Unable to generate signed upload URL for bucket "${targetBucket}". Ensure SUPABASE_SERVICE_ROLE_KEY is set.`,
      });
      return;
    }

    const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
    sendJson(res, 200, {
      success: true,
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path || objectPath,
      publicUrl: pub.publicUrl,
      bucket: targetBucket,
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to prepare Supabase upload.',
    });
  }
}
