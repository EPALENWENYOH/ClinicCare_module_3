/**
 * Clinic Care — Track 3 Dynamic Clinical & Facility Data Models
 * All display names, register codes, bed tags, staff rosters, and intake checklists
 * are configured dynamically by Clinic Admins and persisted in Cloud Firestore.
 */

export type PatientSex = 'MALE' | 'FEMALE';

export type DemographicRule = 'PEDIATRIC' | 'MALE' | 'FEMALE' | 'MATERNITY';

export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE';

export type StaffRole =
  | 'WARD_NURSE'
  | 'TRIAGE_NURSE'
  | 'GENERAL_DOCTOR'
  | 'SPECIALIST'
  | 'RECEPTION'
  | 'ADMIN';

export interface FirestoreAuditMeta {
  ownerUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WardConfig extends FirestoreAuditMeta {
  wardId: string;
  registerCode: string;
  displayName: string;
  demographicRule: DemographicRule;
  minAge: number;
  maxAge: number | null;
  dailyBedRateXaf: number;
  isActive: boolean;
}

export interface BedConfig extends FirestoreAuditMeta {
  bedId: string;
  wardId: string;
  roomLabel: string;
  bedLabel: string;
  registerTag: string;
  status: BedStatus;
  currentAdmissionId?: string | null;
}

export interface StaffMember extends FirestoreAuditMeta {
  staffId: string;
  employeeCode: string;
  fullName: string;
  role: StaffRole;
  assignedWardId: string | null;
  isFloatNurse: boolean;
  isActive: boolean;
}

export interface ChecklistTemplateItem extends FirestoreAuditMeta {
  templateId: string;
  label: string;
  registerFormCode: string;
  requiredForAll: boolean;
  requiredForMinorsOnly: boolean;
  isActive: boolean;
}

export interface Patient extends FirestoreAuditMeta {
  mrn: string;
  fullName: string;
  dob: string;
  age: number;
  sex: PatientSex;
  bloodGroup: string;
  allergies: string[];
  weightKg: number;
  visitCode: string;
  visitorLookupOptIn: boolean;
}

export type AdmissionStatus = 'PENDING_DOCS' | 'ADMITTED' | 'DISCHARGED';

export interface Admission extends FirestoreAuditMeta {
  admissionId: string;
  mrn: string;
  consultId: string;
  bedId: string | null;
  admittingSpecialistId: string;
  wardGenDoctorId: string;
  assignedNurseId: string;
  guardianName?: string;
  guardianIdNumber?: string;
  guardianIdVerified: boolean;
  guardianSignatureCaptured: boolean;
  admissionStatus: AdmissionStatus;
  docVerifications?: Record<string, boolean>;
  billingCleared?: boolean;
  balanceDueXaf?: number;
  totalAmountXaf?: number;
  insuranceCoveredXaf?: number;
  originalBalanceDueXaf?: number;
  insuranceCleared?: boolean;
  admittedAt?: string;
  dischargedAt?: string;
}

export interface WardMarMedication {
  medId: string;
  name: string;
  dose: string;
  route: string;
  scheduledTime: string;
  status: 'DUE' | 'GIVEN';
  givenAt?: string;
  signedByStaffId?: string;
}

export interface VitalsReading {
  bp: string;
  tempC: number;
  pulse: number;
  spo2: number;
  weightKg: number;
  recordedAt: string;
}

export interface WardMarChart extends FirestoreAuditMeta {
  chartId: string;
  admissionId: string;
  mrn?: string;
  wardId?: string;
  nurseId: string;
  vitals: VitalsReading;
  vitalsHistory?: VitalsReading[];
  medications: WardMarMedication[];
}

export interface BillingClearance {
  admissionId: string;
  totalAmountXaf: number;
  insuranceCoveredXaf: number;
  balanceDueXaf: number;
  originalBalanceDueXaf?: number;
  insuranceCleared: boolean;
}

export interface DocumentPrintRecord extends FirestoreAuditMeta {
  docId: string;
  admissionId: string;
  mrn: string;
  type: 'WRISTBAND' | 'A4_SUMMARY';
  printedByStaffId: string;
  printedAt: string;
}

export interface VisitorLocationResult {
  found: boolean;
  wardDisplayName?: string;
  wardRegisterCode?: string;
  roomLabel?: string;
  bedLabel?: string;
  registerTag?: string;
  visitingHoursOpen?: boolean;
  visitingHoursWindow?: string;
}

export interface WardEligibilityResult {
  wardId: string;
  eligible: boolean;
  lockReason?: string;
}

/**
 * Evaluates whether a configured WardConfig is eligible for a patient
 * based on enforced clinical demographic safety rules and configured age bounds.
 */
export function evaluateWardEligibility(
  ward: WardConfig,
  patient: Pick<Patient, 'age' | 'sex'>
): WardEligibilityResult {
  const { age, sex } = patient;

  if (age < 18) {
    if (ward.demographicRule !== 'PEDIATRIC') {
      return {
        wardId: ward.wardId,
        eligible: false,
        lockReason: `Under 18 (${ward.demographicRule} locked)`,
      };
    }
    if (age < ward.minAge || (ward.maxAge !== null && age > ward.maxAge)) {
      return {
        wardId: ward.wardId,
        eligible: false,
        lockReason: `Age range ${ward.minAge}–${ward.maxAge ?? '+'} yrs`,
      };
    }
    return { wardId: ward.wardId, eligible: true };
  }

  // Adult patients (age >= 18)
  if (ward.demographicRule === 'PEDIATRIC') {
    return {
      wardId: ward.wardId,
      eligible: false,
      lockReason: 'Under 18 only',
    };
  }

  if (sex === 'MALE' && ward.demographicRule !== 'MALE') {
    return {
      wardId: ward.wardId,
      eligible: false,
      lockReason: 'Female patients only',
    };
  }

  if (
    sex === 'FEMALE' &&
    ward.demographicRule !== 'FEMALE' &&
    ward.demographicRule !== 'MATERNITY'
  ) {
    return {
      wardId: ward.wardId,
      eligible: false,
      lockReason: 'Male patients only',
    };
  }

  if (age < ward.minAge || (ward.maxAge !== null && age > ward.maxAge)) {
    return {
      wardId: ward.wardId,
      eligible: false,
      lockReason: `Age range ${ward.minAge}–${ward.maxAge ?? '+'} yrs`,
    };
  }

  return { wardId: ward.wardId, eligible: true };
}
