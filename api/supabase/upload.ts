import {
  buildSafeSupabaseObjectPath,
  createServerSupabaseClient,
  ensureSupabasePublicBucket,
  getSupabaseStorageConfig,
  readRawBuffer,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../_supabaseHelper';

export const config = {
  api: {
    bodyParser: false,
  },
};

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
    const rawBody = await readRawBuffer(req);
    if (rawBody.length === 0) {
      sendJson(res, 400, { error: 'Empty media file payload' });
      return;
    }

    const rawFileHeader = Array.isArray(req.headers['x-file-name'])
      ? req.headers['x-file-name'][0]
      : req.headers['x-file-name'];
    const headerName = decodeURIComponent(String(rawFileHeader || 'reel.mp4'));
    const folderHeader = Array.isArray(req.headers['x-folder'])
      ? req.headers['x-folder'][0]
      : req.headers['x-folder'];
    const folder = String(folderHeader || 'reels');
    const contentTypeHeader = Array.isArray(req.headers['content-type'])
      ? req.headers['content-type'][0]
      : req.headers['content-type'];
    const contentType = String(contentTypeHeader || 'video/mp4');
    const objectPath = buildSafeSupabaseObjectPath(headerName, folder);

    const supabase = createServerSupabaseClient(cfg.url, cfg.key);
    const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole);
    if (!bucketCheck.ready && cfg.hasServiceRole) {
      sendJson(res, 400, {
        error: bucketCheck.error || `Supabase bucket "${cfg.bucket}" is not available.`,
      });
      return;
    }

    const targetBucket = bucketCheck.bucket || cfg.bucket;
    const { error } = await supabase.storage.from(targetBucket).upload(objectPath, rawBody, {
      contentType,
      upsert: true,
      cacheControl: '3600',
    });

    if (error) {
      sendJson(res, 400, { error: error.message || 'Supabase Storage upload failed.' });
      return;
    }

    const { data: pub } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
    sendJson(res, 200, {
      success: true,
      publicUrl: pub.publicUrl,
      storagePath: objectPath,
      bucket: targetBucket,
      sizeBytes: rawBody.length,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Media upload exceeds server proxy limit.' });
      return;
    }
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to upload media to Supabase Storage.',
    });
  }
}
