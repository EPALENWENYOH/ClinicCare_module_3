import type {
  Admission,
  BillingClearance,
  Patient,
  WardMarChart,
} from '../types/track3';

export const SAMPLE_PATIENTS: Patient[] = [
  {
    mrn: 'CC-2026-0842',
    fullName: 'Amina Mbarga',
    dob: '2014-05-14',
    age: 12,
    sex: 'FEMALE',
    bloodGroup: 'O+',
    allergies: ['Penicillin'],
    weightKg: 38.5,
    visitCode: 'SP-842K',
    visitorLookupOptIn: true,
  },
  {
    mrn: 'CC-2026-0915',
    fullName: 'Jean-Paul Fotso',
    dob: '1984-09-21',
    age: 42,
    sex: 'MALE',
    bloodGroup: 'A+',
    allergies: ['Sulfonamides', 'Latex'],
    weightKg: 78.0,
    visitCode: 'SP-915M',
    visitorLookupOptIn: true,
  },
  {
    mrn: 'CC-2026-0938',
    fullName: 'Clarisse Nguemo',
    dob: '1999-11-03',
    age: 27,
    sex: 'FEMALE',
    bloodGroup: 'B+',
    allergies: [],
    weightKg: 64.2,
    visitCode: 'SP-938F',
    visitorLookupOptIn: true,
  },
  {
    mrn: 'CC-2026-0951',
    fullName: 'Lucas Ondoa',
    dob: '2021-02-10',
    age: 5,
    sex: 'MALE',
    bloodGroup: 'O-',
    allergies: ['Ibuprofen'],
    weightKg: 18.4,
    visitCode: 'SP-951P',
    visitorLookupOptIn: false,
  },
  {
    mrn: 'CC-2026-0839',
    fullName: 'Koffi Ndongo',
    dob: '2019-08-12',
    age: 7,
    sex: 'MALE',
    bloodGroup: 'B+',
    allergies: [],
    weightKg: 23.5,
    visitCode: 'SP-839P',
    visitorLookupOptIn: true,
  },
  {
    mrn: 'CC-2026-0811',
    fullName: 'Bernard Etoundi',
    dob: '1975-03-19',
    age: 51,
    sex: 'MALE',
    bloodGroup: 'O+',
    allergies: ['Aspirin'],
    weightKg: 82.0,
    visitCode: 'SP-811M',
    visitorLookupOptIn: true,
  },
];

export const INITIAL_ADMISSIONS: Admission[] = [
  {
    admissionId: 'ADM-2026-0842',
    mrn: 'CC-2026-0842',
    consultId: 'CON-9901',
    bedId: 'bed-ped-204-b',
    admittingSpecialistId: 'st-sp-201',
    wardGenDoctorId: 'st-gd-301',
    assignedNurseId: 'st-rn-101',
    guardianName: 'Hélène Mbarga',
    guardianIdNumber: 'CM-20419881',
    guardianIdVerified: false,
    guardianSignatureCaptured: false,
    admissionStatus: 'PENDING_DOCS',
  },
  {
    admissionId: 'ADM-2026-0915',
    mrn: 'CC-2026-0915',
    consultId: 'CON-9914',
    bedId: null,
    admittingSpecialistId: 'st-sp-202',
    wardGenDoctorId: 'st-gd-302',
    assignedNurseId: 'st-rn-104',
    guardianIdVerified: false,
    guardianSignatureCaptured: false,
    admissionStatus: 'PENDING_DOCS',
  },
  {
    admissionId: 'ADM-2026-0938',
    mrn: 'CC-2026-0938',
    consultId: 'CON-9922',
    bedId: null,
    admittingSpecialistId: 'st-sp-203',
    wardGenDoctorId: 'st-gd-301',
    assignedNurseId: 'st-rn-109',
    guardianIdVerified: false,
    guardianSignatureCaptured: false,
    admissionStatus: 'PENDING_DOCS',
  },
  {
    admissionId: 'ADM-2026-0951',
    mrn: 'CC-2026-0951',
    consultId: 'CON-9930',
    bedId: null,
    admittingSpecialistId: 'st-sp-201',
    wardGenDoctorId: 'st-gd-301',
    assignedNurseId: 'st-rn-101',
    guardianName: '',
    guardianIdVerified: false,
    guardianSignatureCaptured: false,
    admissionStatus: 'PENDING_DOCS',
  },
  {
    admissionId: 'ADM-2026-0839',
    mrn: 'CC-2026-0839',
    consultId: 'CON-9870',
    bedId: 'bed-ped-201-b',
    admittingSpecialistId: 'st-sp-201',
    wardGenDoctorId: 'st-gd-301',
    assignedNurseId: 'st-rn-101',
    guardianName: 'Pauline Ndongo',
    guardianIdNumber: 'CM-19843310',
    guardianIdVerified: true,
    guardianSignatureCaptured: true,
    admissionStatus: 'ADMITTED',
    admittedAt: '2026-12-03T09:15:00.000Z',
  },
  {
    admissionId: 'ADM-2026-0811',
    mrn: 'CC-2026-0811',
    consultId: 'CON-9855',
    bedId: 'bed-mal-301-b',
    admittingSpecialistId: 'st-sp-202',
    wardGenDoctorId: 'st-gd-302',
    assignedNurseId: 'st-rn-104',
    guardianIdVerified: false,
    guardianSignatureCaptured: false,
    admissionStatus: 'ADMITTED',
    admittedAt: '2026-12-02T14:30:00.000Z',
  },
];

/**
 * Dynamic checklist verification map keyed by [admissionId][templateId] -> boolean
 */
export const INITIAL_DOC_VERIFICATIONS: Record<
  string,
  Record<string, boolean>
> = {
  'ADM-2026-0842': {
    'tpl-adm-slip': true,
    'tpl-id-cert': true,
    'tpl-consent': false,
    'tpl-insurance': true,
    'tpl-minor-auth': false,
  },
  'ADM-2026-0915': {
    'tpl-adm-slip': true,
    'tpl-id-cert': false,
    'tpl-consent': false,
    'tpl-insurance': true,
  },
  'ADM-2026-0938': {
    'tpl-adm-slip': true,
    'tpl-id-cert': true,
    'tpl-consent': false,
    'tpl-insurance': false,
  },
  'ADM-2026-0951': {
    'tpl-adm-slip': true,
    'tpl-id-cert': false,
    'tpl-consent': false,
    'tpl-insurance': false,
    'tpl-minor-auth': false,
  },
  'ADM-2026-0839': {
    'tpl-adm-slip': true,
    'tpl-id-cert': true,
    'tpl-consent': true,
    'tpl-insurance': true,
    'tpl-minor-auth': true,
  },
  'ADM-2026-0811': {
    'tpl-adm-slip': true,
    'tpl-id-cert': true,
    'tpl-consent': true,
    'tpl-insurance': true,
  },
};

export const INITIAL_MAR_CHARTS: WardMarChart[] = [
  {
    chartId: 'MAR-2026-0839',
    admissionId: 'ADM-2026-0839',
    nurseId: 'st-rn-101',
    vitals: {
      bp: '102/64',
      tempC: 37.4,
      pulse: 92,
      spo2: 99,
      weightKg: 23.5,
      recordedAt: '10:30',
    },
    medications: [
      {
        medId: 'med-0839-1',
        name: 'Amoxicillin Suspension',
        dose: '250 mg',
        route: 'PO',
        scheduledTime: '08:00',
        status: 'GIVEN',
        givenAt: '08:05',
        signedByStaffId: 'st-rn-101',
      },
      {
        medId: 'med-0839-2',
        name: 'Paracetamol Syrup',
        dose: '350 mg',
        route: 'PO',
        scheduledTime: '14:00',
        status: 'DUE',
      },
      {
        medId: 'med-0839-3',
        name: 'Oral Rehydration Solution',
        dose: '200 mL',
        route: 'PO',
        scheduledTime: '16:00',
        status: 'DUE',
      },
    ],
  },
  {
    chartId: 'MAR-2026-0811',
    admissionId: 'ADM-2026-0811',
    nurseId: 'st-rn-104',
    vitals: {
      bp: '128/82',
      tempC: 36.9,
      pulse: 76,
      spo2: 98,
      weightKg: 82.0,
      recordedAt: '09:45',
    },
    medications: [
      {
        medId: 'med-0811-1',
        name: 'Ceftriaxone',
        dose: '1 g',
        route: 'IV',
        scheduledTime: '08:00',
        status: 'GIVEN',
        givenAt: '08:12',
        signedByStaffId: 'st-rn-104',
      },
      {
        medId: 'med-0811-2',
        name: 'Amlodipine',
        dose: '5 mg',
        route: 'PO',
        scheduledTime: '14:00',
        status: 'DUE',
      },
    ],
  },
];

export function createDefaultMarChart(
  admissionId: string,
  patient: Patient,
  nurseId: string
): WardMarChart {
  const isChild = patient.age < 18;
  return {
    chartId: `MAR-${admissionId}`,
    admissionId,
    nurseId,
    vitals: {
      bp: isChild ? '106/66' : '120/78',
      tempC: 37.1,
      pulse: isChild ? 88 : 74,
      spo2: 99,
      weightKg: patient.weightKg,
      recordedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    },
    medications: [
      {
        medId: `med-${admissionId}-1`,
        name: isChild ? 'Paracetamol' : 'Paracetamol 500 mg',
        dose: isChild ? `${Math.round(patient.weightKg * 15)} mg` : '1000 mg',
        route: 'PO',
        scheduledTime: '14:00',
        status: 'DUE',
      },
      {
        medId: `med-${admissionId}-2`,
        name: 'Azithromycin',
        dose: isChild ? '250 mg' : '500 mg',
        route: 'PO',
        scheduledTime: '20:00',
        status: 'DUE',
      },
    ],
  };
}

export const INITIAL_BILLING_CLEARANCES: BillingClearance[] = [
  {
    admissionId: 'ADM-2026-0839',
    totalAmountXaf: 225000,
    insuranceCoveredXaf: 150000,
    balanceDueXaf: 75000,
    insuranceCleared: false,
  },
  {
    admissionId: 'ADM-2026-0811',
    totalAmountXaf: 340000,
    insuranceCoveredXaf: 220000,
    balanceDueXaf: 120000,
    insuranceCleared: false,
  },
];

export function createDefaultBillingClearance(
  admissionId: string,
  dailyRateXaf: number
): BillingClearance {
  const totalAmountXaf = dailyRateXaf * 2 + 45000;
  const insuranceCoveredXaf = Math.round(totalAmountXaf * 0.7);
  return {
    admissionId,
    totalAmountXaf,
    insuranceCoveredXaf,
    balanceDueXaf: totalAmountXaf - insuranceCoveredXaf,
    insuranceCleared: false,
  };
}
