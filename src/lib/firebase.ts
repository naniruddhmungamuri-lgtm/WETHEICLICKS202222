import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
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
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firestore DB using custom database ID if provided in config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
export const auth = getAuth(app);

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
        if (key.toLowerCase().includes('audio')) {
          val = 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3';
        } else {
          val = '';
        }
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
