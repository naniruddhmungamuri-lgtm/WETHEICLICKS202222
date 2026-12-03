import {
  createServerSupabaseClient,
  ensureSupabasePublicBucket,
  getSupabaseStorageConfig,
  readJsonBody,
  sendJson,
  type ServerlessReq,
  type ServerlessRes,
} from '../_supabaseHelper';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  const cfg = getSupabaseStorageConfig();
  if (!cfg.configured) {
    sendJson(res, 503, {
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Supabase Storage is not configured yet.',
    });
    return;
  }

  const supabase = createServerSupabaseClient(cfg.url, cfg.key);

  if (req.method === 'GET') {
    try {
      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole);
      if (!bucketCheck.ready && cfg.hasServiceRole) {
        sendJson(res, 400, {
          error: bucketCheck.error || `Bucket "${cfg.bucket}" could not be found or created.`,
        });
        return;
      }

      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { data, error } = await supabase.storage.from(targetBucket).list('reels', {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      });

      if (error) {
        sendJson(res, 400, { error: error.message });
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

      sendJson(res, 200, { success: true, bucket: targetBucket, files });
      return;
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Failed to list Supabase reels.',
      });
      return;
    }
  }

  if (req.method === 'DELETE') {
    try {
      const body = await readJsonBody(req);
      const rawPath = String(body.storagePath || '').trim();
      if (
        !rawPath ||
        rawPath.includes('..') ||
        (!rawPath.startsWith('reels/') && !rawPath.startsWith('reel-audio/'))
      ) {
        sendJson(res, 400, { error: 'Invalid Supabase storage path.' });
        return;
      }

      const bucketCheck = await ensureSupabasePublicBucket(supabase, cfg.bucket, cfg.hasServiceRole);
      const targetBucket = bucketCheck.bucket || cfg.bucket;
      const { error } = await supabase.storage.from(targetBucket).remove([rawPath]);
      if (error) {
        sendJson(res, 400, { error: error.message });
        return;
      }
      sendJson(res, 200, { success: true, deletedPath: rawPath });
      return;
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Failed to delete from Supabase Storage.',
      });
      return;
    }
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
