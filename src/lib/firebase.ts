import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  deleteDoc,
  getDocFromServer
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firestore DB using custom database ID if provided in config
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-iclicksstudio-7bf6c09f-6ea4-49de-bc65-1d7111435d77';
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
];

export const ADMIN_GOOGLE_EMAILS = [
  'naniruddhmungamuri@gmail.com',
  'iclicks@wetheiclicks.com',
];

export function isAuthorizedAdminEmail(email?: string | null, configuredAdminEmail?: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  if (ADMIN_GOOGLE_EMAILS.includes(clean)) return true;
  if (configuredAdminEmail && configuredAdminEmail.trim().toLowerCase() === clean) return true;
  return false;
}

// In-memory Google OAuth access token cache (never stored in localStorage/sessionStorage)
let inMemoryGoogleAccessToken: string | null = null;
let googleSignInInFlight = false;

export const getInMemoryGoogleAccessToken = (): string | null => inMemoryGoogleAccessToken;

export const setInMemoryGoogleAccessToken = (token: string | null): void => {
  inMemoryGoogleAccessToken = token;
};

export const isGoogleSignInInFlight = (): boolean => googleSignInInFlight;

function buildGoogleAuthProvider(requestWorkspaceScopes = true): GoogleAuthProvider {
  const googleProvider = new GoogleAuthProvider();
  if (requestWorkspaceScopes) {
    WORKSPACE_SCOPES.forEach((scope) => googleProvider.addScope(scope));
  }
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  return googleProvider;
}

export async function firebaseGoogleSignIn(options?: {
  requestWorkspaceScopes?: boolean;
  useRedirectFallback?: boolean;
}): Promise<{ user: User; accessToken: string | null }> {
  const requestWorkspaceScopes = options?.requestWorkspaceScopes !== false;
  const googleProvider = buildGoogleAuthProvider(requestWorkspaceScopes);

  try {
    googleSignInInFlight = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      inMemoryGoogleAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: inMemoryGoogleAccessToken };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (options?.useRedirectFallback && (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')) {
      await signInWithRedirect(auth, googleProvider);
      throw new Error('REDIRECT_STARTED');
    }
    throw err;
  } finally {
    googleSignInInFlight = false;
  }
}

export async function firebaseGoogleSignInRedirect(requestWorkspaceScopes = true): Promise<void> {
  const googleProvider = buildGoogleAuthProvider(requestWorkspaceScopes);
  await signInWithRedirect(auth, googleProvider);
}

export async function resolveFirebaseRedirectSignIn(): Promise<{ user: User; accessToken: string | null } | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      inMemoryGoogleAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: inMemoryGoogleAccessToken };
  } catch (err) {
    console.warn('Firebase redirect result check:', err);
    return null;
  }
}

export async function firebaseSignOut(): Promise<void> {
  inMemoryGoogleAccessToken = null;
  await signOut(auth);
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      inMemoryGoogleAccessToken = null;
    }
    callback(user);
  });
}

export interface FirebaseReelUploadResult {
  downloadUrl: string;
  storagePath: string;
  sizeBytes: number;
  contentType: string;
  uploadedBy: string;
}

export async function uploadReelMediaToFirebaseStorage(
  file: File,
  options?: {
    folder?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<FirebaseReelUploadResult> {
  const cleanName =
    file.name
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(-80) || 'reel.mp4';
  const folder = (options?.folder || 'reels').replace(/^\/+|\/+$/g, '');
  const objectPath = `${folder}/${Date.now()}-${cleanName}`;
  const fileRef = storageRef(storage, objectPath);
  const contentType = file.type || 'video/mp4';

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(fileRef, file, {
      contentType,
      customMetadata: {
        originalName: file.name,
        uploadedBy: auth.currentUser?.email || auth.currentUser?.uid || 'studio-admin',
      },
    });

    // Guard against hanging forever when Firebase Storage bucket is not activated
    let settled = false;
    const failSafeTimer = window.setTimeout(() => {
      if (!settled) {
        try {
          uploadTask.cancel();
        } catch {
          // Ignore cancel error
        }
        settled = true;
        reject(new Error('FIREBASE_STORAGE_UNAVAILABLE: Storage upload timed out or bucket is not enabled yet.'));
      }
    }, 45000);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && options?.onProgress) {
          const pct = Math.min(99, Math.max(1, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)));
          options.onProgress(pct);
        }
      },
      (error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(failSafeTimer);
        const code = (error as { code?: string })?.code || '';
        const serverResponse = (error as { serverResponse?: string })?.serverResponse || '';
        if (
          code === 'storage/bucket-not-found' ||
          code === 'storage/project-not-found' ||
          code === 'storage/unknown' ||
          code === 'storage/retry-limit-exceeded' ||
          serverResponse.includes('Not Found') ||
          error.message.includes('404')
        ) {
          reject(
            new Error(
              'FIREBASE_STORAGE_UNAVAILABLE: Enable Storage in Firebase Console (Storage → Get started) or use Google Drive upload.'
            )
          );
          return;
        }
        if (code === 'storage/unauthorized') {
          reject(
            new Error(
              'FIREBASE_STORAGE_UNAUTHORIZED: Sign in with Google via Firebase or update Firebase Storage security rules.'
            )
          );
          return;
        }
        reject(error);
      },
      async () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(failSafeTimer);
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          options?.onProgress?.(100);
          resolve({
            downloadUrl,
            storagePath: objectPath,
            sizeBytes: file.size,
            contentType,
            uploadedBy: auth.currentUser?.email || '',
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteReelFromFirebaseStorage(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    const fileRef = storageRef(storage, storagePath);
    await deleteObject(fileRef);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code !== 'storage/object-not-found') {
      console.warn('Unable to delete reel from Firebase Storage:', err);
    }
  }
}

// Validate connection to Firestore on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Types & Helpers for Firestore Collections
export const COLLECTIONS = {
  BOOKINGS: 'bookings',
  REELS: 'reels',
  PACKAGES: 'packages',
  FORM_CONFIG: 'form_configs',
  TEAM_MEMBERS: 'teamMembers',
  SLOTS: 'slots',
  SOCIALS: 'socials',
  WHY_CHOOSE: 'why_choose',
  CLIENT_REVIEWS: 'client_reviews',
};

// Generic Real-Time Firestore Subscription
export function subscribeToCollection<T>(
  collectionName: string,
  onUpdate: (data: T[]) => void,
  onError?: (error: unknown) => void
) {
  try {
    const colRef = collection(db, collectionName);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items = snapshot.docs.map((docItem) => {
          const data = docItem.data();
          return { id: docItem.id, ...data } as unknown as T;
        });
        onUpdate(items);
      },
      (error) => {
        console.error(`Firestore subscribe error [${collectionName}]:`, error);
        if (onError) {
          onError(error);
        } else {
          try {
            handleFirestoreError(error, OperationType.LIST, collectionName);
          } catch {
            // Structured error logged for diagnostics without crashing listener thread
          }
        }
      }
    );
  } catch (err) {
    console.error(`Error setting up listener for ${collectionName}:`, err);
    return () => {};
  }
}

// Subscribe to single document
export function subscribeToDocument<T>(
  collectionName: string,
  docId: string,
  onUpdate: (data: T | null) => void
) {
  const path = `${collectionName}/${docId}`;
  try {
    const docRef = doc(db, collectionName, docId);
    return onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          onUpdate({ id: docSnap.id, ...docSnap.data() } as unknown as T);
        } else {
          onUpdate(null);
        }
      },
      (error) => {
        console.error(`Firestore doc subscribe error [${path}]:`, error);
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Structured error logged for diagnostics without crashing listener thread
        }
      }
    );
  } catch (err) {
    console.error(`Error setting up doc listener for ${path}:`, err);
    return () => {};
  }
}

// Sanitize document payloads to ensure no base64 string exceeds Firestore's 1MB limit
function sanitizeFirestorePayload(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map(sanitizeFirestorePayload);
  }
  const source = data as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    let val = source[key];
    if (val === undefined) {
      continue;
    }
    if (typeof val === 'string') {
      // If a base64 string or data URL is extremely large (>250KB), sanitize it to avoid exceeding 1MB doc limit
      if (val.length > 250000 && (val.startsWith('data:') || val.startsWith('blob:'))) {
        val = '';
      }
    } else if (typeof val === 'object' && val !== null) {
      val = sanitizeFirestorePayload(val);
    }
    clean[key] = val;
  }
  return clean;
}

// Upsert Document with Specific ID
export async function setFirestoreDoc(collectionName: string, docId: string, data: unknown) {
  const path = `${collectionName}/${docId}`;
  try {
    const docRef = doc(db, collectionName, docId);
    const sanitizedData = sanitizeFirestorePayload(data);
    await setDoc(docRef, sanitizedData as Record<string, unknown>, { merge: true });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Add New Document with Auto-Generated ID
export async function addFirestoreDoc(collectionName: string, data: unknown) {
  try {
    const colRef = collection(db, collectionName);
    const sanitizedData = sanitizeFirestorePayload(data);
    const docRef = await addDoc(colRef, sanitizedData as Record<string, unknown>);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, collectionName);
  }
}

// Delete Document
export async function deleteFirestoreDoc(collectionName: string, docId: string) {
  const path = `${collectionName}/${docId}`;
  try {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
