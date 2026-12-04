import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  createDefaultBillingClearance,
  createDefaultMarChart,
} from '../data/seedData';
import type {
  Admission,
  BedConfig,
  BedStatus,
  ChecklistTemplateItem,
  DocumentPrintRecord,
  Patient,
  StaffMember,
  VisitorLocationResult,
  VitalsReading,
  WardConfig,
  WardMarChart,
  WardMarMedication,
} from '../types/clinic';
import { FIRESTORE_COLLECTIONS } from './collections';
import { handleFirestoreError, OperationType } from './errorHandler';
import { db, isUserBootstrappedAdmin } from './firebaseConfig';

function clipStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out = {} as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

export function makeEntityId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildScopedQuery(
  collectionName: string,
  user: User,
  extraConstraints: QueryConstraint[] = []
) {
  const colRef = collection(db, collectionName);
  const isAdmin = isUserBootstrappedAdmin(user.email, user.emailVerified);
  if (isAdmin) {
    return extraConstraints.length > 0 ? query(colRef, ...extraConstraints) : colRef;
  }
  return query(colRef, where('ownerUid', '==', user.uid), ...extraConstraints);
}

export function subscribeCollection<T>(
  collectionName: string,
  user: User,
  onData: (items: T[], hasPendingWrites: boolean) => void,
  onError?: (error: Error) => void
): () => void {
  const q = buildScopedQuery(collectionName, user);
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as T);
      onData(items, snapshot.metadata.hasPendingWrites);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

// ---------------------------------------------------------------------------
// Admin Facility & Register CRUD
// ---------------------------------------------------------------------------

export async function createWardDoc(
  user: User,
  input: Omit<WardConfig, 'wardId'>
): Promise<WardConfig> {
  const wardId = makeEntityId('ward');
  const payload: WardConfig = {
    wardId,
    registerCode: clipStr(input.registerCode.toUpperCase(), 32),
    displayName: clipStr(input.displayName, 120),
    demographicRule: input.demographicRule,
    minAge: Math.max(0, Math.min(120, Math.trunc(input.minAge))),
    maxAge:
      input.maxAge === null
        ? null
        : Math.max(input.minAge, Math.min(150, Math.trunc(input.maxAge))),
    dailyBedRateXaf: Math.max(0, Math.trunc(input.dailyBedRateXaf)),
    isActive: Boolean(input.isActive),
    ownerUid: user.uid,
  };
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.WARDS, wardId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.WARDS}/${wardId}`
    );
  }
}

export async function updateWardDoc(
  wardId: string,
  patch: Partial<Omit<WardConfig, 'wardId'>>
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (patch.registerCode !== undefined)
    sanitized.registerCode = clipStr(patch.registerCode.toUpperCase(), 32);
  if (patch.displayName !== undefined)
    sanitized.displayName = clipStr(patch.displayName, 120);
  if (patch.demographicRule !== undefined)
    sanitized.demographicRule = patch.demographicRule;
  if (patch.minAge !== undefined)
    sanitized.minAge = Math.max(0, Math.min(120, Math.trunc(patch.minAge)));
  if (patch.maxAge !== undefined)
    sanitized.maxAge =
      patch.maxAge === null ? null : Math.max(0, Math.min(150, Math.trunc(patch.maxAge)));
  if (patch.dailyBedRateXaf !== undefined)
    sanitized.dailyBedRateXaf = Math.max(0, Math.trunc(patch.dailyBedRateXaf));
  if (patch.isActive !== undefined) sanitized.isActive = Boolean(patch.isActive);

  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.WARDS, wardId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.WARDS}/${wardId}`
    );
  }
}

export async function deleteWardDoc(wardId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.WARDS, wardId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${FIRESTORE_COLLECTIONS.WARDS}/${wardId}`
    );
  }
}

export async function createBedDoc(
  user: User,
  input: Omit<BedConfig, 'bedId'>
): Promise<BedConfig> {
  const bedId = makeEntityId('bed');
  const payload: BedConfig = {
    bedId,
    wardId: clipStr(input.wardId, 128),
    roomLabel: clipStr(input.roomLabel, 80),
    bedLabel: clipStr(input.bedLabel, 80),
    registerTag: clipStr(input.registerTag || input.bedLabel, 40),
    status: input.status,
    currentAdmissionId: input.currentAdmissionId ?? null,
    ownerUid: user.uid,
  };
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.BEDS, bedId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.BEDS}/${bedId}`
    );
  }
}

export async function updateBedDoc(
  bedId: string,
  patch: Partial<Omit<BedConfig, 'bedId'>>
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (patch.wardId !== undefined) sanitized.wardId = clipStr(patch.wardId, 128);
  if (patch.roomLabel !== undefined)
    sanitized.roomLabel = clipStr(patch.roomLabel, 80);
  if (patch.bedLabel !== undefined)
    sanitized.bedLabel = clipStr(patch.bedLabel, 80);
  if (patch.registerTag !== undefined)
    sanitized.registerTag = clipStr(patch.registerTag, 40);
  if (patch.status !== undefined) sanitized.status = patch.status;
  if (patch.currentAdmissionId !== undefined)
    sanitized.currentAdmissionId = patch.currentAdmissionId;

  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.BEDS, bedId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.BEDS}/${bedId}`
    );
  }
}

export async function updateBedStatusDoc(
  bedId: string,
  status: BedStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.BEDS, bedId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.BEDS}/${bedId}`
    );
  }
}

export async function deleteBedDoc(bedId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.BEDS, bedId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${FIRESTORE_COLLECTIONS.BEDS}/${bedId}`
    );
  }
}

export async function createStaffDoc(
  user: User,
  input: Omit<StaffMember, 'staffId'>
): Promise<StaffMember> {
  const staffId = makeEntityId('st');
  const payload: StaffMember = {
    staffId,
    employeeCode: clipStr(input.employeeCode.toUpperCase(), 32),
    fullName: clipStr(input.fullName, 120),
    role: input.role,
    assignedWardId: input.assignedWardId ? clipStr(input.assignedWardId, 128) : null,
    isFloatNurse: Boolean(input.isFloatNurse),
    isActive: Boolean(input.isActive),
    ownerUid: user.uid,
  };
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.STAFF, staffId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.STAFF}/${staffId}`
    );
  }
}

export async function updateStaffDoc(
  staffId: string,
  patch: Partial<Omit<StaffMember, 'staffId'>>
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (patch.employeeCode !== undefined)
    sanitized.employeeCode = clipStr(patch.employeeCode.toUpperCase(), 32);
  if (patch.fullName !== undefined)
    sanitized.fullName = clipStr(patch.fullName, 120);
  if (patch.role !== undefined) sanitized.role = patch.role;
  if (patch.assignedWardId !== undefined)
    sanitized.assignedWardId = patch.assignedWardId
      ? clipStr(patch.assignedWardId, 128)
      : null;
  if (patch.isFloatNurse !== undefined)
    sanitized.isFloatNurse = Boolean(patch.isFloatNurse);
  if (patch.isActive !== undefined) sanitized.isActive = Boolean(patch.isActive);

  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.STAFF, staffId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.STAFF}/${staffId}`
    );
  }
}

export async function deleteStaffDoc(staffId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.STAFF, staffId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${FIRESTORE_COLLECTIONS.STAFF}/${staffId}`
    );
  }
}

export async function createChecklistTemplateDoc(
  user: User,
  input: Omit<ChecklistTemplateItem, 'templateId'>
): Promise<ChecklistTemplateItem> {
  const templateId = makeEntityId('tpl');
  const payload: ChecklistTemplateItem = {
    templateId,
    label: clipStr(input.label, 160),
    registerFormCode: clipStr(input.registerFormCode.toUpperCase(), 40),
    requiredForAll: Boolean(input.requiredForAll),
    requiredForMinorsOnly: Boolean(input.requiredForMinorsOnly),
    isActive: Boolean(input.isActive),
    ownerUid: user.uid,
  };
  try {
    await setDoc(
      doc(db, FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES, templateId),
      {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
    return payload;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES}/${templateId}`
    );
  }
}

export async function updateChecklistTemplateDoc(
  templateId: string,
  patch: Partial<Omit<ChecklistTemplateItem, 'templateId'>>
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (patch.label !== undefined) sanitized.label = clipStr(patch.label, 160);
  if (patch.registerFormCode !== undefined)
    sanitized.registerFormCode = clipStr(
      patch.registerFormCode.toUpperCase(),
      40
    );
  if (patch.requiredForAll !== undefined)
    sanitized.requiredForAll = Boolean(patch.requiredForAll);
  if (patch.requiredForMinorsOnly !== undefined)
    sanitized.requiredForMinorsOnly = Boolean(patch.requiredForMinorsOnly);
  if (patch.isActive !== undefined) sanitized.isActive = Boolean(patch.isActive);

  try {
    await updateDoc(
      doc(db, FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES, templateId),
      {
        ...sanitized,
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES}/${templateId}`
    );
  }
}

export async function deleteChecklistTemplateDoc(
  templateId: string
): Promise<void> {
  try {
    await deleteDoc(
      doc(db, FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES, templateId)
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES}/${templateId}`
    );
  }
}

export async function clearFacilityConfigDocs(user: User): Promise<void> {
  const colNames = [
    FIRESTORE_COLLECTIONS.BEDS,
    FIRESTORE_COLLECTIONS.WARDS,
    FIRESTORE_COLLECTIONS.STAFF,
    FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES,
  ];

  for (const colName of colNames) {
    try {
      const snap = await getDocs(buildScopedQuery(colName, user));
      if (snap.empty) continue;
      const batch = writeBatch(db);
      let ops = 0;
      for (const docSnap of snap.docs) {
        if (colName === FIRESTORE_COLLECTIONS.BEDS) {
          const data = docSnap.data() as BedConfig;
          if (data.status === 'OCCUPIED') continue;
        }
        batch.delete(docSnap.ref);
        ops += 1;
      }
      if (ops > 0) {
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, colName);
    }
  }
}

// ---------------------------------------------------------------------------
// Patients, Admissions & Transactional Care Workflows
// ---------------------------------------------------------------------------

export async function registerPatientAndAdmission(
  user: User,
  patient: Patient,
  admission: Admission
): Promise<void> {
  const sanitizedPatient: Patient = {
    ...patient,
    fullName: clipStr(patient.fullName, 120),
    bloodGroup: clipStr(patient.bloodGroup || 'O+', 12),
    allergies: patient.allergies
      .map((a) => clipStr(a, 80))
      .filter(Boolean)
      .slice(0, 20),
    visitCode: clipStr(patient.visitCode, 32),
    ownerUid: user.uid,
  };

  const sanitizedAdmission: Admission = {
    ...admission,
    docVerifications: admission.docVerifications ?? {},
    billingCleared: false,
    balanceDueXaf: admission.balanceDueXaf ?? 0,
    totalAmountXaf: admission.totalAmountXaf ?? 0,
    insuranceCoveredXaf: admission.insuranceCoveredXaf ?? 0,
    insuranceCleared: false,
    ownerUid: user.uid,
  };

  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.PATIENTS, sanitizedPatient.mrn), {
      ...stripUndefined(sanitizedPatient as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.PATIENTS}/${sanitizedPatient.mrn}`
    );
  }

  try {
    await setDoc(
      doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, sanitizedAdmission.admissionId),
      {
        ...stripUndefined(
          sanitizedAdmission as unknown as Record<string, unknown>
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.ADMISSIONS}/${sanitizedAdmission.admissionId}`
    );
  }
}

export async function updatePatientOptIn(
  mrn: string,
  visitorLookupOptIn: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.PATIENTS, mrn), {
      visitorLookupOptIn,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.PATIENTS}/${mrn}`
    );
  }
}

export async function updateAdmissionPrep(
  admissionId: string,
  patch: Partial<
    Pick<
      Admission,
      | 'bedId'
      | 'admittingSpecialistId'
      | 'wardGenDoctorId'
      | 'assignedNurseId'
      | 'guardianName'
      | 'guardianIdNumber'
      | 'guardianIdVerified'
      | 'guardianSignatureCaptured'
      | 'docVerifications'
    >
  >
): Promise<void> {
  const sanitized: Record<string, unknown> = { ...patch };
  if (patch.guardianName !== undefined) {
    sanitized.guardianName = clipStr(patch.guardianName, 120);
  }
  if (patch.guardianIdNumber !== undefined) {
    sanitized.guardianIdNumber = clipStr(patch.guardianIdNumber, 64);
  }
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, admissionId), {
      ...stripUndefined(sanitized),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.ADMISSIONS}/${admissionId}`
    );
  }
}

export async function finalizeAdmissionTransaction(params: {
  admissionId: string;
  bedId: string;
  patient: Patient;
  ward: WardConfig;
  checklistTemplates: ChecklistTemplateItem[];
  activeNurseId: string;
}): Promise<void> {
  const {
    admissionId,
    bedId,
    patient,
    ward,
    checklistTemplates,
    activeNurseId,
  } = params;

  const isMinor = patient.age < 18;
  const applicableTemplates = checklistTemplates.filter(
    (t) =>
      t.isActive &&
      (t.requiredForAll || (t.requiredForMinorsOnly && isMinor))
  );

  const admissionRef = doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, admissionId);
  const bedRef = doc(db, FIRESTORE_COLLECTIONS.BEDS, bedId);
  const chartId = `MAR-${admissionId}`;
  const marChartRef = doc(db, FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS, chartId);

  try {
    await runTransaction(db, async (tx) => {
      const [admSnap, bedSnap, marSnap] = await Promise.all([
        tx.get(admissionRef),
        tx.get(bedRef),
        tx.get(marChartRef),
      ]);

      if (!admSnap.exists()) {
        throw new Error('ADMISSION_NOT_FOUND');
      }
      if (!bedSnap.exists()) {
        throw new Error('BED_NOT_FOUND');
      }

      const admData = admSnap.data() as Admission;
      const bedData = bedSnap.data() as BedConfig;

      if (admData.admissionStatus !== 'PENDING_DOCS') {
        throw new Error('ADMISSION_ALREADY_FINALIZED');
      }
      if (bedData.status !== 'AVAILABLE') {
        throw new Error('BED_NOT_AVAILABLE');
      }

      const verifications = admData.docVerifications ?? {};
      const allDocsVerified =
        applicableTemplates.length > 0 &&
        applicableTemplates.every((tpl) => Boolean(verifications[tpl.templateId]));
      if (!allDocsVerified) {
        throw new Error('CHECKLIST_INCOMPLETE');
      }

      if (
        isMinor &&
        (!admData.guardianName?.trim() ||
          !admData.guardianIdVerified ||
          !admData.guardianSignatureCaptured)
      ) {
        throw new Error('GUARDIAN_VERIFICATION_REQUIRED');
      }

      const admittedAt = new Date().toISOString();
      const billing = createDefaultBillingClearance(
        admissionId,
        ward.dailyBedRateXaf
      );

      tx.update(bedRef, {
        status: 'OCCUPIED',
        currentAdmissionId: admissionId,
        updatedAt: serverTimestamp(),
      });

      tx.update(admissionRef, {
        admissionStatus: 'ADMITTED',
        admittedAt,
        bedId,
        billingCleared: false,
        balanceDueXaf: billing.balanceDueXaf,
        totalAmountXaf: billing.totalAmountXaf,
        insuranceCoveredXaf: billing.insuranceCoveredXaf,
        insuranceCleared: false,
        updatedAt: serverTimestamp(),
      });

      if (!marSnap.exists()) {
        const defaultChart = createDefaultMarChart(
          admissionId,
          patient,
          admData.assignedNurseId || activeNurseId
        );
        tx.set(marChartRef, {
          ...defaultChart,
          mrn: patient.mrn,
          wardId: ward.wardId,
          vitalsHistory: [defaultChart.vitals],
          ownerUid: admData.ownerUid ?? '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      [
        'ADMISSION_NOT_FOUND',
        'BED_NOT_FOUND',
        'ADMISSION_ALREADY_FINALIZED',
        'BED_NOT_AVAILABLE',
        'CHECKLIST_INCOMPLETE',
        'GUARDIAN_VERIFICATION_REQUIRED',
      ].includes(error.message)
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${FIRESTORE_COLLECTIONS.ADMISSIONS}/${admissionId}`
    );
  }
}

export async function updateAdmissionBilling(
  admissionId: string,
  patch: {
    balanceDueXaf?: number;
    originalBalanceDueXaf?: number;
    insuranceCleared?: boolean;
    billingCleared?: boolean;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, admissionId), {
      ...stripUndefined(patch as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.ADMISSIONS}/${admissionId}`
    );
  }
}

export async function dischargePatientTransaction(
  admissionId: string
): Promise<void> {
  const admissionRef = doc(db, FIRESTORE_COLLECTIONS.ADMISSIONS, admissionId);

  try {
    await runTransaction(db, async (tx) => {
      const admSnap = await tx.get(admissionRef);
      if (!admSnap.exists()) {
        throw new Error('ADMISSION_NOT_FOUND');
      }
      const admData = admSnap.data() as Admission;
      if (admData.admissionStatus !== 'ADMITTED') {
        throw new Error('ADMISSION_NOT_ADMITTED');
      }

      const balanceDue = admData.balanceDueXaf ?? 0;
      const insuranceCleared = Boolean(admData.insuranceCleared);
      if (balanceDue > 0 && !insuranceCleared) {
        throw new Error('DISCHARGE_BLOCKED_BILLING');
      }

      const targetBedId = admData.bedId;
      let bedRef = targetBedId
        ? doc(db, FIRESTORE_COLLECTIONS.BEDS, targetBedId)
        : null;
      const bedSnap = bedRef ? await tx.get(bedRef) : null;

      const dischargedAt = new Date().toISOString();

      tx.update(admissionRef, {
        admissionStatus: 'DISCHARGED',
        dischargedAt,
        billingCleared: true,
        updatedAt: serverTimestamp(),
      });

      if (bedRef && bedSnap?.exists()) {
        const bedData = bedSnap.data() as BedConfig;
        if (bedData.status === 'OCCUPIED') {
          tx.update(bedRef, {
            status: 'CLEANING',
            currentAdmissionId: null,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      [
        'ADMISSION_NOT_FOUND',
        'ADMISSION_NOT_ADMITTED',
        'DISCHARGE_BLOCKED_BILLING',
      ].includes(error.message)
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${FIRESTORE_COLLECTIONS.ADMISSIONS}/${admissionId}`
    );
  }
}

export async function saveMarVitals(params: {
  chartId: string;
  mrn: string;
  nurseId: string;
  vitals: VitalsReading;
  vitalsHistory: VitalsReading[];
}): Promise<void> {
  const { chartId, mrn, nurseId, vitals, vitalsHistory } = params;
  const nextHistory = [...vitalsHistory, vitals].slice(-200);

  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS, chartId), {
      vitals: {
        ...vitals,
        bp: clipStr(vitals.bp, 32),
      },
      vitalsHistory: nextHistory,
      nurseId: clipStr(nurseId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS}/${chartId}`
    );
  }

  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.PATIENTS, mrn), {
      weightKg: vitals.weightKg,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.PATIENTS}/${mrn}`
    );
  }
}

export async function updateMarMedications(params: {
  chartId: string;
  nurseId: string;
  medications: WardMarMedication[];
}): Promise<void> {
  const { chartId, nurseId, medications } = params;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS, chartId), {
      medications: medications.slice(0, 50),
      nurseId: clipStr(nurseId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS}/${chartId}`
    );
  }
}

export async function logDocumentPrintRecord(
  user: User,
  params: {
    admissionId: string;
    mrn: string;
    type: 'WRISTBAND' | 'A4_SUMMARY';
    printedByStaffId: string;
  }
): Promise<DocumentPrintRecord> {
  const docId = makeEntityId('prt');
  const record: DocumentPrintRecord = {
    docId,
    admissionId: clipStr(params.admissionId, 128),
    mrn: clipStr(params.mrn, 128),
    type: params.type,
    printedByStaffId: clipStr(params.printedByStaffId || 'STAFF', 128),
    printedAt: new Date().toISOString(),
    ownerUid: user.uid,
  };

  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.DOCUMENTS_PRINTS, docId), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${FIRESTORE_COLLECTIONS.DOCUMENTS_PRINTS}/${docId}`
    );
  }
}

/**
 * Privacy-safe Visitor Room-Finder lookup.
 * Requires exact case-insensitive Full Name AND Visit Code AND visitorLookupOptIn === true.
 * Returns ONLY ward, room, bed, register tag, and visiting hours status (no PII/clinical data).
 */
export async function lookupVisitorLocation(
  user: User,
  params: { fullName: string; visitCode: string },
  wards: WardConfig[],
  beds: BedConfig[]
): Promise<VisitorLocationResult> {
  const normalizedName = params.fullName.trim().toLowerCase();
  const normalizedCode = params.visitCode.trim().toUpperCase();

  if (!normalizedName || !normalizedCode) {
    return { found: false };
  }

  try {
    const patientsSnap = await getDocs(
      buildScopedQuery(FIRESTORE_COLLECTIONS.PATIENTS, user)
    );

    const matchedPatient = patientsSnap.docs
      .map((d) => d.data() as Patient)
      .find(
        (p) =>
          p.visitorLookupOptIn === true &&
          p.fullName.trim().toLowerCase() === normalizedName &&
          p.visitCode.trim().toUpperCase() === normalizedCode
      );

    if (!matchedPatient) {
      return { found: false };
    }

    const admissionsSnap = await getDocs(
      buildScopedQuery(FIRESTORE_COLLECTIONS.ADMISSIONS, user)
    );

    const activeAdmission = admissionsSnap.docs
      .map((d) => d.data() as Admission)
      .find(
        (a) =>
          a.mrn === matchedPatient.mrn &&
          a.admissionStatus === 'ADMITTED' &&
          Boolean(a.bedId)
      );

    if (!activeAdmission || !activeAdmission.bedId) {
      return { found: false };
    }

    const bed = beds.find((b) => b.bedId === activeAdmission.bedId);
    const ward = bed ? wards.find((w) => w.wardId === bed.wardId) : undefined;

    if (!bed || !ward) {
      return { found: false };
    }

    const hour = new Date().getHours();
    const visitingHoursOpen =
      (hour >= 11 && hour < 14) || (hour >= 17 && hour < 20);

    return {
      found: true,
      wardDisplayName: ward.displayName,
      wardRegisterCode: ward.registerCode,
      roomLabel: bed.roomLabel,
      bedLabel: bed.bedLabel,
      registerTag: bed.registerTag,
      visitingHoursOpen,
      visitingHoursWindow: '11:00–14:00 · 17:00–20:00',
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      FIRESTORE_COLLECTIONS.PATIENTS
    );
  }
}
