import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  collection,
  doc,
  type Firestore,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshotsInSync,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  SAMPLE_BEDS_REGISTER,
  SAMPLE_CHECKLIST_TEMPLATES,
  SAMPLE_STAFF_REGISTER,
  SAMPLE_WARDS_REGISTER,
} from '../data/sampleRegister';
import {
  INITIAL_ADMISSIONS,
  INITIAL_BILLING_CLEARANCES,
  INITIAL_DOC_VERIFICATIONS,
  INITIAL_MAR_CHARTS,
  SAMPLE_PATIENTS,
} from '../data/seedData';
import { FIRESTORE_COLLECTIONS } from './collections';
import { handleFirestoreError, OperationType } from './errorHandler';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'epalemactec@gmail.com';

export function isUserBootstrappedAdmin(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  return (
    emailVerified === true &&
    typeof email === 'string' &&
    email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let db: Firestore;
try {
  db = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export { app, auth, db, googleProvider };

export interface SyncStatus {
  isOnline: boolean;
  hasPendingWrites: boolean;
  lastSyncedAt: string | null;
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeToSyncStatus(
  onStatus: (status: SyncStatus) => void
): () => void {
  let isOnline =
    typeof navigator !== 'undefined' ? navigator.onLine : true;
  let hasPendingWrites = false;
  let lastSyncedAt: string | null = null;

  const emit = () => {
    onStatus({ isOnline, hasPendingWrites, lastSyncedAt });
  };

  const handleOnline = () => {
    isOnline = true;
    emit();
  };

  const handleOffline = () => {
    isOnline = false;
    emit();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  const unsubSync = onSnapshotsInSync(db, () => {
    hasPendingWrites = false;
    lastSyncedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    emit();
  });

  emit();

  return () => {
    unsubSync();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    }
  };
}

function cleanObject<T extends Record<string, unknown>>(obj: T): T {
  const result = {} as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as T;
}

/**
 * Seeds the sample Santé Plus Clinic register into Cloud Firestore sequentially
 * so parent documents (wards, patients) exist before dependent records (beds, admissions, MAR charts).
 * Skips document IDs that already exist to preserve live edits and createdAt immutability.
 */
export async function seedClinicRegisterToFirestore(
  ownerUid: string,
  isAdminUser = false
): Promise<{ seededCount: number }> {
  const existingIds = async (colName: string): Promise<Set<string>> => {
    try {
      const q = isAdminUser
        ? collection(db, colName)
        : query(collection(db, colName), where('ownerUid', '==', ownerUid));
      const snap = await getDocs(q);
      return new Set(snap.docs.map((d) => d.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  const [
    existingWards,
    existingBeds,
    existingStaff,
    existingTemplates,
    existingPatients,
    existingAdmissions,
    existingCharts,
  ] = await Promise.all([
    existingIds(FIRESTORE_COLLECTIONS.WARDS),
    existingIds(FIRESTORE_COLLECTIONS.BEDS),
    existingIds(FIRESTORE_COLLECTIONS.STAFF),
    existingIds(FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES),
    existingIds(FIRESTORE_COLLECTIONS.PATIENTS),
    existingIds(FIRESTORE_COLLECTIONS.ADMISSIONS),
    existingIds(FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS),
  ]);

  let seededCount = 0;

  // Batch 1: Parent / root entities (wards, staff, checklistTemplates, patients)
  const batch1 = writeBatch(db);
  let batch1Ops = 0;

  for (const w of SAMPLE_WARDS_REGISTER) {
    if (!existingWards.has(w.wardId)) {
      batch1.set(
        doc(db, FIRESTORE_COLLECTIONS.WARDS, w.wardId),
        cleanObject({
          ...w,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch1Ops += 1;
      seededCount += 1;
    }
  }

  for (const s of SAMPLE_STAFF_REGISTER) {
    if (!existingStaff.has(s.staffId)) {
      batch1.set(
        doc(db, FIRESTORE_COLLECTIONS.STAFF, s.staffId),
        cleanObject({
          ...s,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch1Ops += 1;
      seededCount += 1;
    }
  }

  for (const tpl of SAMPLE_CHECKLIST_TEMPLATES) {
    if (!existingTemplates.has(tpl.templateId)) {
      batch1.set(
        doc(db, FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES, tpl.templateId),
        cleanObject({
          ...tpl,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch1Ops += 1;
      seededCount += 1;
    }
  }

  for (const p of SAMPLE_PATIENTS) {
    if (!existingPatients.has(p.mrn)) {
      batch1.set(
        doc(db, FIRESTORE_COLLECTIONS.PATIENTS, p.mrn),
        cleanObject({
          ...p,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch1Ops += 1;
      seededCount += 1;
    }
  }

  if (batch1Ops > 0) {
    try {
      await batch1.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed/batch1');
    }
  }

  // Batch 2: Dependent entities (beds referencing wards, admissions referencing patients)
  const batch2 = writeBatch(db);
  let batch2Ops = 0;

  for (const b of SAMPLE_BEDS_REGISTER) {
    if (!existingBeds.has(b.bedId)) {
      const currentAdmissionId =
        b.bedId === 'bed-ped-201-b'
          ? 'ADM-2026-0839'
          : b.bedId === 'bed-mal-301-b'
            ? 'ADM-2026-0811'
            : null;
      batch2.set(
        doc(db, FIRESTORE_COLLECTIONS.BEDS, b.bedId),
        cleanObject({
          ...b,
          currentAdmissionId,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch2Ops += 1;
      seededCount += 1;
    }
  }

  for (const adm of INITIAL_ADMISSIONS) {
    if (!existingAdmissions.has(adm.admissionId)) {
      const billing = INITIAL_BILLING_CLEARANCES.find(
        (b) => b.admissionId === adm.admissionId
      );
      const balanceDueXaf = billing?.balanceDueXaf ?? 0;
      const insuranceCleared = billing?.insuranceCleared ?? false;
      const billingCleared =
        adm.admissionStatus === 'DISCHARGED' ||
        (billing ? balanceDueXaf === 0 || insuranceCleared : false);

      batch2.set(
        doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, adm.admissionId),
        cleanObject({
          ...adm,
          docVerifications: INITIAL_DOC_VERIFICATIONS[adm.admissionId] ?? {},
          billingCleared,
          balanceDueXaf,
          totalAmountXaf: billing?.totalAmountXaf ?? 0,
          insuranceCoveredXaf: billing?.insuranceCoveredXaf ?? 0,
          insuranceCleared,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch2Ops += 1;
      seededCount += 1;
    }
  }

  if (batch2Ops > 0) {
    try {
      await batch2.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed/batch2');
    }
  }

  // Batch 3: Child records (wardMarCharts referencing admissions)
  const batch3 = writeBatch(db);
  let batch3Ops = 0;

  for (const chart of INITIAL_MAR_CHARTS) {
    if (!existingCharts.has(chart.chartId)) {
      const adm = INITIAL_ADMISSIONS.find(
        (a) => a.admissionId === chart.admissionId
      );
      const bed = adm?.bedId
        ? SAMPLE_BEDS_REGISTER.find((b) => b.bedId === adm.bedId)
        : undefined;
      batch3.set(
        doc(db, FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS, chart.chartId),
        cleanObject({
          ...chart,
          mrn: adm?.mrn ?? '',
          wardId: bed?.wardId ?? '',
          vitalsHistory: chart.vitalsHistory ?? [chart.vitals],
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch3Ops += 1;
      seededCount += 1;
    }
  }

  if (batch3Ops > 0) {
    try {
      await batch3.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed/batch3');
    }
  }

  return { seededCount };
}
