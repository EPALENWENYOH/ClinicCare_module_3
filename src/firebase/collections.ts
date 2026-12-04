export const FIRESTORE_COLLECTIONS = {
  WARDS: 'wards',
  BEDS: 'beds',
  STAFF: 'staff',
  CHECKLIST_TEMPLATES: 'checklistTemplates',
  PATIENTS: 'patients',
  ADMISSIONS: 'admissions',
  WARD_MAR_CHARTS: 'wardMarCharts',
  DOCUMENTS_PRINTS: 'documentsPrints',
  ADMINS: 'admins',
} as const;

export type FirestoreCollectionName =
  (typeof FIRESTORE_COLLECTIONS)[keyof typeof FIRESTORE_COLLECTIONS];
