export interface SupabaseStorageStatus {
  configured: boolean;
  hasServiceRole: boolean;
  bucket: string;
  ready: boolean;
  message: string;
  staticHost?: boolean;
}

export interface SupabaseReelUploadResult {
  publicUrl: string;
  storagePath: string;
  bucket: string;
  sizeBytes: number;
  contentType: string;
}

export interface SupabaseVideoItem {
  name: string;
  path: string;
  size?: number;
  createdAt?: string;
  mimeType: string;
  publicUrl: string;
}

export async function getSupabaseStorageStatus(): Promise<SupabaseStorageStatus> {
  try {
    const res = await fetch(`/api/supabase/status?t=${Date.now()}`, {
      cache: 'no-store',
    });
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) {
      return {
        configured: false,
        hasServiceRole: false,
        bucket: 'reels',
        ready: false,
        staticHost: true,
        message: 'Supabase Storage backend route is unavailable on this host. Re-deploy from AI Studio or host with server.ts enabled.',
      };
    }
    const data = await res.json();
    return {
      configured: Boolean(data?.configured),
      hasServiceRole: Boolean(data?.hasServiceRole),
      bucket: String(data?.bucket || 'reels'),
      ready: Boolean(data?.ready),
      staticHost: false,
      message: String(data?.message || ''),
    };
  } catch {
    return {
      configured: false,
      hasServiceRole: false,
      bucket: 'reels',
      ready: false,
      message: 'Unable to check Supabase Storage connection.',
    };
  }
}

function uploadViaSignedUrlWithProgress(
  signedUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.setRequestHeader('x-upsert', 'true');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.max(2, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        let parsedMessage = '';
        try {
          const body = JSON.parse(xhr.responseText || '{}');
          parsedMessage = body?.message || body?.error || '';
        } catch {
          parsedMessage = '';
        }
        if (xhr.status === 413 || /maximum allowed size/i.test(parsedMessage)) {
          reject(
            new Error(
              'Video exceeds your Supabase Storage per-file limit (50 MB on Free tier). Compress the video under 50 MB or sign in with Google Drive for larger 4K files.'
            )
          );
          return;
        }
        reject(new Error(parsedMessage || `SUPABASE_SIGNED_UPLOAD_HTTP_${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('SUPABASE_SIGNED_UPLOAD_NETWORK_ERROR'));
    };

    xhr.send(file);
  });
}

function uploadViaServerProxyWithProgress(
  file: File,
  folder: string,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<SupabaseReelUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/supabase/upload', true);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-Folder', folder);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(95, Math.max(5, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data?.success && data?.publicUrl) {
          onProgress?.(100);
          resolve({
            publicUrl: data.publicUrl as string,
            storagePath: String(data.storagePath || ''),
            bucket: String(data.bucket || 'reels'),
            sizeBytes: Number(data.sizeBytes || file.size),
            contentType,
          });
          return;
        }
        if (xhr.status === 503 || data?.code === 'SUPABASE_NOT_CONFIGURED') {
          reject(new Error(`SUPABASE_NOT_CONFIGURED: ${data?.error || 'Supabase secrets not set'}`));
          return;
        }
        reject(new Error(data?.error || `Supabase upload failed (HTTP ${xhr.status}).`));
      } catch {
        reject(new Error(`Supabase upload failed (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading reel to Supabase Storage.'));
    };

    xhr.send(file);
  });
}

export async function ensureSupabaseReelH264(storagePath: string): Promise<{
  converted: boolean;
  codec?: string;
}> {
  if (!storagePath || !storagePath.startsWith('reels/')) {
    return { converted: false };
  }
  try {
    const res = await fetch('/api/supabase/ensure-h264', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storagePath }),
    });
    const ctype = res.headers.get('content-type') || '';
    if (!res.ok || !ctype.includes('application/json')) {
      return { converted: false };
    }
    const data = await res.json();
    return {
      converted: Boolean(data?.converted),
      codec: typeof data?.codec === 'string' ? data.codec : undefined,
    };
  } catch {
    return { converted: false };
  }
}

export async function uploadReelMediaToSupabase(
  file: File,
  options?: {
    folder?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<SupabaseReelUploadResult> {
  const folder = (options?.folder || 'reels').replace(/^\/+|\/+$/g, '') || 'reels';
  const contentType = file.type || 'video/mp4';

  const prepRes = await fetch('/api/supabase/prepare-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType,
      folder,
    }),
  });

  const prepCtype = prepRes.headers.get('content-type') || '';
  if (!prepCtype.includes('application/json')) {
    throw new Error('SUPABASE_NOT_CONFIGURED: Supabase upload route is unavailable on this host.');
  }

  const prepData = await prepRes.json();
  if (prepRes.status === 503 || prepData?.code === 'SUPABASE_NOT_CONFIGURED') {
    throw new Error(`SUPABASE_NOT_CONFIGURED: ${prepData?.error || 'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'}`);
  }

  let uploadedResult: SupabaseReelUploadResult | null = null;

  if (prepRes.ok && prepData?.signedUrl && prepData?.publicUrl) {
    try {
      await uploadViaSignedUrlWithProgress(
        prepData.signedUrl,
        file,
        contentType,
        (pct) => options?.onProgress?.(folder === 'reels' ? Math.min(92, pct) : pct)
      );
      uploadedResult = {
        publicUrl: prepData.publicUrl as string,
        storagePath: String(prepData.path || ''),
        bucket: String(prepData.bucket || 'reels'),
        sizeBytes: file.size,
        contentType,
      };
    } catch (directErr) {
      if (file.size <= 28 * 1024 * 1024) {
        uploadedResult = await uploadViaServerProxyWithProgress(file, folder, contentType, (pct) =>
          options?.onProgress?.(folder === 'reels' ? Math.min(92, pct) : pct)
        );
      } else {
        throw directErr;
      }
    }
  } else if (file.size <= 28 * 1024 * 1024) {
    uploadedResult = await uploadViaServerProxyWithProgress(file, folder, contentType, (pct) =>
      options?.onProgress?.(folder === 'reels' ? Math.min(92, pct) : pct)
    );
  }

  if (!uploadedResult) {
    throw new Error(
      prepData?.error ||
        'Unable to prepare signed Supabase Storage upload. Set SUPABASE_SERVICE_ROLE_KEY for files over 28 MB.'
    );
  }

  if (folder === 'reels' && uploadedResult.storagePath) {
    options?.onProgress?.(95);
    await ensureSupabaseReelH264(uploadedResult.storagePath);
    options?.onProgress?.(100);
  }

  return uploadedResult;
}

export async function listSupabaseReelVideos(): Promise<SupabaseVideoItem[]> {
  const res = await fetch('/api/supabase/reels');
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Unable to load videos from Supabase Storage.');
  }
  return Array.isArray(data.files) ? (data.files as SupabaseVideoItem[]) : [];
}

export async function deleteReelFromSupabase(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const res = await fetch('/api/supabase/reels', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ storagePath }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to delete video from Supabase Storage.');
  }
}
