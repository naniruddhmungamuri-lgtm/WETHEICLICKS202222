import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { auth } from './firebase';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
];

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

// Flag to prevent clearing token mid-popup login
let isSigningIn = false;
// In-memory access token cache (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export interface DriveUploadResult {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  shareUrl: string;
  embedUrl: string;
  streamUrl: string;
  thumbnailUrl: string;
  isPublicShared: boolean;
}

export interface DriveVideoItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  shareUrl: string;
  embedUrl: string;
  streamUrl: string;
  thumbnailUrl: string;
}

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleDriveSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Workspace permission was not granted.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedAccessToken;

export const getDriveCurrentUser = (): User | null => auth.currentUser;

export const driveLogout = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

export const clearCachedDriveToken = (): void => {
  cachedAccessToken = null;
};

export function extractGoogleDriveFileId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const url = rawUrl.trim();
  const patterns = [
    /drive\.google\.com\/file\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?[^#]*\bid=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?[^#]*\bid=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/thumbnail\?[^#]*\bid=([a-zA-Z0-9_-]+)/i,
    /drive\.usercontent\.google\.com\/download\?[^#]*\bid=([a-zA-Z0-9_-]+)/i,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function getGoogleDriveEmbedUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function getGoogleDriveShareUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
}

export function getGoogleDriveThumbnailUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
}

export function getGoogleDriveProxyThumbUrl(fileId: string): string {
  return `/api/drive/thumb/${encodeURIComponent(fileId)}`;
}

export function getGoogleDriveStreamUrl(fileId: string): string {
  return `/api/drive/video/${encodeURIComponent(fileId)}`;
}

export async function ensureDriveFilePublic(fileId: string, accessToken: string): Promise<boolean> {
  try {
    const permRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone',
        }),
      }
    );
    if (permRes.status === 401) {
      clearCachedDriveToken();
      throw new Error('DRIVE_AUTH_EXPIRED');
    }
    return permRes.ok;
  } catch (err) {
    if (err instanceof Error && err.message === 'DRIVE_AUTH_EXPIRED') {
      throw err;
    }
    return false;
  }
}

async function findOrCreateDriveFolder(
  accessToken: string,
  folderName = 'iCLICKS Reels'
): Promise<string | null> {
  const query = encodeURIComponent(
    `name='${folderName.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (searchRes.status === 401) {
    clearCachedDriveToken();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData?.files?.[0]?.id) {
      return searchData.files[0].id as string;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  if (createRes.status === 401) {
    clearCachedDriveToken();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (!createRes.ok) {
    return null;
  }

  const created = await createRes.json();
  return (created?.id as string) || null;
}

function uploadBlobWithProgress(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ id: string; name: string; mimeType?: string; size?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText);
          onProgress?.(100);
          resolve(parsed);
        } catch {
          reject(new Error('Invalid response received from Google Drive upload.'));
        }
      } else if (xhr.status === 401) {
        clearCachedDriveToken();
        reject(new Error('DRIVE_AUTH_EXPIRED'));
      } else {
        reject(new Error(`Google Drive upload failed (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading video file to Google Drive.'));
    };

    xhr.send(file);
  });
}

export async function uploadMediaToGoogleDrive(
  file: File,
  accessToken: string,
  options?: {
    folderName?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<DriveUploadResult> {
  const folderId = await findOrCreateDriveFolder(
    accessToken,
    options?.folderName || 'iCLICKS Reels'
  );

  const mimeType = file.type || 'video/mp4';
  const metadata: Record<string, unknown> = {
    name: file.name,
    mimeType,
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify(metadata),
    }
  );

  if (initRes.status === 401) {
    clearCachedDriveToken();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(`Could not start Google Drive upload (${initRes.status}): ${errText || 'Check permissions'}`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('Google Drive did not return a resumable upload session URL.');
  }

  const uploaded = await uploadBlobWithProgress(uploadUrl, file, options?.onProgress);
  if (!uploaded?.id) {
    throw new Error('Google Drive upload completed without returning a file ID.');
  }

  // Share uploaded file as public viewer so website visitors can play the reel
  const isPublicShared = await ensureDriveFilePublic(uploaded.id, accessToken);
  if (!isPublicShared) {
    console.warn('Warning: could not set public viewer permission on Google Drive file:', uploaded.id);
  }

  return {
    fileId: uploaded.id,
    name: uploaded.name || file.name,
    mimeType: uploaded.mimeType || mimeType,
    sizeBytes: uploaded.size ? Number(uploaded.size) : file.size,
    shareUrl: getGoogleDriveShareUrl(uploaded.id),
    embedUrl: getGoogleDriveEmbedUrl(uploaded.id),
    streamUrl: getGoogleDriveStreamUrl(uploaded.id),
    thumbnailUrl: getGoogleDriveThumbnailUrl(uploaded.id),
    isPublicShared,
  };
}

export async function listAppDriveVideos(accessToken: string): Promise<DriveVideoItem[]> {
  const q = encodeURIComponent("mimeType contains 'video/' and trashed = false");
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=50&fields=files(id,name,mimeType,size,createdTime)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    clearCachedDriveToken();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (!res.ok) {
    throw new Error(`Unable to load Google Drive videos (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const files = (data?.files || []) as Array<{
    id: string;
    name: string;
    mimeType: string;
    size?: string;
    createdTime?: string;
  }>;

  return files.map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    size: f.size,
    createdTime: f.createdTime,
    shareUrl: getGoogleDriveShareUrl(f.id),
    embedUrl: getGoogleDriveEmbedUrl(f.id),
    streamUrl: getGoogleDriveStreamUrl(f.id),
    thumbnailUrl: getGoogleDriveThumbnailUrl(f.id),
  }));
}

export async function deleteDriveFile(fileId: string, accessToken: string): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    clearCachedDriveToken();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to remove file from Google Drive (HTTP ${res.status}).`);
  }
}
