import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AdmissionStatus,
  BedStatus,
  DemographicRule,
  Patient,
  StaffRole,
  WardConfig,
} from '../types/track3';

export type AppLanguage = 'en' | 'fr';

const STORAGE_KEY = 'clinic_care_lang';

const TRANSLATIONS = {
  en: {
    // Top bar & Navigation
    brandTitle: 'Clinic Care · Santé Plus',
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
    lightLabel: 'Light',
    darkLabel: 'Dark',
    langAriaLabel: 'Select language',
    tabAdmissions: 'Admissions & Beds',
    tabWardMar: 'Ward MAR & Vitals',
    tabDischarge: 'Discharge & Billing',
    tabDocuments: 'Print & Documents',
    tabAdminSetup: 'Admin Setup',
    admissionsQueue: 'Admissions Queue',
    newPatientBtn: 'New Patient',
    registerPatientTitle: 'Register New Inpatient',
    patientSexLabel: 'Sex',
    patientAgeLabel: 'Age (yrs)',
    patientWeightLabel: 'Weight (kg)',
    patientAllergiesLabel: 'Allergies (optional, comma-separated)',
    patientAllergiesPlaceholder: 'e.g. Penicillin, Latex',
    addToQueueBtn: 'Add to Queue',
    invalidPatientInput: 'Enter a valid name, age (0–120), and weight (> 0 kg).',
    statusAdmittedShort: 'Admitted',
    statusDischargedShort: 'Discharged',

    // Common & Units
    yrs: 'yrs',
    yrShort: 'y',
    female: 'Female',
    male: 'Male',
    femaleShort: 'F',
    maleShort: 'M',
    perDay: 'FCFA/day',
    fcfa: 'FCFA',
    unassigned: 'Unassigned',
    pending: 'Pending',
    verified: 'Verified',
    active: 'Active',
    inactive: 'Inactive',
    edit: 'Edit',
    cancel: 'Cancel',
    yes: 'Yes',
    no: 'No',

    // Status labels
    bedAvailable: 'AVAILABLE',
    bedOccupied: 'OCCUPIED',
    bedCleaning: 'CLEANING',
    bedMaintenance: 'MAINTENANCE',
    bedSelected: 'SELECTED',
    bedAssigned: 'ASSIGNED',
    admPendingDocs: 'PENDING_DOCS',
    admAdmitted: 'ADMITTED',
    admDischarged: 'DISCHARGED',

    // DemographicWardRouter
    emptyConfigTitle: 'No Clinic Wards or Beds Configured',
    emptyConfigBody:
      "Configure your clinic's wards, room numbers, and bed labels in Admin Setup—or load the sample register setup—to begin assigning inpatient beds.",
    goToAdminSetup: 'Go to Admin Setup',
    noEligibleWard: 'No Eligible Ward Configured',
    selectWard: 'Select Ward',
    showingAvailable: 'Showing Available',
    availableOnly: 'Available Only',
    availableCountSuffix: 'Available',
    noMatchingBedsPrefix: 'No matching beds configured in',
    showAllBeds: 'Show All Beds',
    addBedsInAdmin: 'Add Beds in Admin Setup',
    assignedBed: 'Assigned Bed',
    selectedBed: 'Selected Bed',
    detailsBtn: 'Details',
    checklistBtn: 'Checklist',
    markCleanBtn: 'Mark Clean',

    // AdmissionGatePanel
    admissionGate: 'Admission Gate',
    selectAvailableBedFirst: 'Select an available bed from an eligible ward first.',
    changeBed: 'Change',
    admittingSpecialist: 'Admitting Specialist',
    wardGeneralDoctor: 'Ward General Doctor',
    assignedNurse: 'Assigned Nurse',
    noActiveSpecialists: 'No active specialists',
    noActiveGps: 'No active GPs',
    noActiveNurses: 'No active nurses',
    selectStaffOption: 'Select staff...',
    admissionChecklistTitle: 'Admission Register Checklist',
    noChecklistConfigured: 'No active checklist items configured in Admin Setup.',
    pediatricGuardianGate: 'Pediatric Guardian Gate (Under 18)',
    guardianName: 'Guardian Name',
    guardianNamePlaceholder: 'Enter parent or legal guardian name',
    guardianIdVerified: 'Guardian ID Verified',
    signatureCaptured: 'Signature Captured',
    bedLockedSuffix: 'Bed Locked',
    finalizeAdmissionCta: 'Finalize Admission & Lock Bed',

    // WardMarVitalsBoard
    noAdmittedTitle: 'No Admitted Patients Yet',
    noAdmittedBody: 'Finalize an admission first to begin charting vitals and medications.',
    noActiveWardNursesTitle: 'No Active Ward Nurses Configured',
    noActiveWardNursesBody: 'Add an active Ward Nurse in Admin Setup to access MAR charting.',
    activeWardNurse: 'Active Ward Nurse',
    floatPool: 'Float Pool',
    noWardAssigned: 'No Ward Assigned',
    floatNurseOn: 'Float Nurse: ON',
    floatNurseOff: 'Float Nurse: OFF',
    admittedPatients: 'Admitted Patients',
    activeCountSuffix: 'Active',
    lockedLabel: 'Locked',
    dueCountSuffix: 'Due',
    wardLockedTitle: '403 Ward-Locked: Charting Restricted',
    wardLockedAssignedTo: 'is assigned to',
    wardLockedAdmittedIn: 'is admitted in',
    breakGlassPlaceholder: 'Break-glass override reason',
    breakGlassUnlock: 'Break-Glass Unlock',
    breakGlassActivePrefix: 'Break-Glass Override Active:',
    vitalsLogger: 'Vitals Logger',
    lastRecorded: 'Last recorded:',
    bpLabel: 'BP (mmHg)',
    tempLabel: 'Temp (°C)',
    pulseLabel: 'Pulse (bpm)',
    spo2Label: 'SpO2 (%)',
    weightLabel: 'Weight (kg)',
    vitalsSavedAt: 'Vitals saved at',
    vitalsUpdateHint: 'Update measurements and save to bedside chart.',
    vitalsValidationError: 'Enter valid BP, temp (30–45°C), pulse (20–250), SpO2 (50–100%), and weight (> 0 kg).',
    vitalsHistoryCount: 'Readings logged:',
    saveVitals: 'Save Vitals',
    marTitle: 'Medication Administration Record (MAR)',
    addMedBtn: 'Add Medication',
    medNameLabel: 'Medication Name',
    medNamePlaceholder: 'e.g. Ceftriaxone',
    medDoseLabel: 'Dose',
    medDosePlaceholder: 'e.g. 500 mg',
    medRouteLabel: 'Route',
    medTimeLabel: 'Time',
    addToMarBtn: 'Add to MAR',
    pediatricWeightCheck: 'Pediatric Weight Check:',
    maxParacetamol: 'Max Paracetamol',
    perDoseSuffix: 'mg/dose',
    routeLabel: 'Route:',
    scheduledLabel: 'Scheduled:',
    administeredAt: 'Administered',
    signedPrefix: 'Signed:',
    dueBadge: 'Due',
    administerBtn: 'Administer',

    // BillingGatedDischargePanel
    noActiveAdmissionsTitle: 'No Active Inpatient Admissions',
    noActiveAdmissionsBody: 'Admit a patient first before processing discharge clearance.',
    inpatientDischarge: 'Inpatient Discharge',
    dischargedCleaningPill: 'Discharged · Cleaning',
    billingClearedPill: 'Billing Cleared',
    dueShortPrefix: 'Due:',
    bedStatusPrefix: 'Bed:',
    billingInsuranceClearance: 'Billing & Insurance Clearance',
    revertUnpaid: 'Revert to Unpaid Balance',
    simulateClearance: 'Insurance Clearance',
    recordFullPayment: 'Record Cash / Full Payment',
    dischargeCompletedTitle: 'Discharge Completed',
    dischargeBlockedTitle: 'Discharge Blocked: Unpaid Balance',
    dischargeBlockedBodyBefore: 'An unpaid balance of',
    dischargeBlockedBodyAfter:
      'remains without insurance clearance. Settle balance or verify insurance clearance before completing discharge.',
    billingClearedReadyTitle: 'Billing Cleared · Ready for Discharge',
    totalInpatientCharges: 'Total Inpatient Charges',
    insuranceCovered: 'Insurance Covered',
    insuranceCleared: 'Insurance Cleared',
    balanceDue: 'Balance Due',
    openDischargePreview: 'Open Discharge Summary & Print Preview',
    markBedCleanAvailable: 'Mark Bed Cleaned (Ready for Admission)',
    bedMarkedAvailableMsg: 'Bed is now cleaned and available for new admissions.',
    completeDischarge: 'Complete Discharge',
    markedDischarged: 'Admission marked',
    transitionedTo: 'transitioned to',
    andBed: 'and bed',
    balanceClearedMsg: 'Balance cleared. Completing discharge will mark the admission',
    andMoveBed: 'and move bed',
    toWord: 'to',

    // DocumentPrintPreview
    noRecordsToPreview: 'No patient records available to preview.',
    patientRecordLabel: 'Patient Record',
    wristbandViewTab: 'Patient Wristband View',
    a4SummaryViewTab: 'A4 Clinical Summary View',
    shareBtn: 'Share',
    sharedFeedback: 'Shared',
    copiedFeedback: 'Copied to clipboard',
    readyFeedback: 'Ready to share',
    cancelledFeedback: 'Share cancelled',
    printPreviewBtn: 'Print',
    printA4Btn: 'Print A4',
    printWristbandBtn: 'Print Wristband',
    downloadPdfBtn: 'Download PDF',
    pdfDownloadedFeedback: 'PDF downloaded',
    printSandboxFallbackMsg:
      'Embedded preview blocked browser print dialog — downloaded printable PDF instead.',
    wristbandSubtitle: 'Inpatient Identification Wristband',
    patientNameCaps: 'PATIENT NAME',
    ageSexLabel: 'Age / Sex:',
    wardBedLabel: 'Ward / Bed:',
    admittingShort: 'Admitting:',
    wardMdShort: 'Ward MD:',
    mrnCaps: 'MEDICAL RECORD NO.',
    allergiesCaps: 'ALLERGIES:',
    noneReportedCaps: 'NONE REPORTED',
    noKnownAllergies: 'No Known Allergies',
    a4BrandHeader: 'CLINIC CARE · SANTÉ PLUS POLYCLINIC',
    a4DischargeTitle: 'Clinical Discharge Summary',
    a4AdmissionTitle: 'Clinical Admission Summary',
    a4Subtitle: 'Inpatient Department (IPD) · Official Medical Record',
    statusPrefix: 'Status:',
    patientDemographics: 'Patient Demographics',
    fullNameLabel: 'Full Name',
    ageSexCol: 'Age / Sex',
    dobLabel: 'Date of Birth',
    weightCol: 'Weight',
    allergiesCol: 'Allergies',
    wardPlacementCareTeam: 'Ward Placement & Care Team',
    assignedWardCol: 'Assigned Ward',
    pendingWard: 'Pending Ward',
    assignedBedCol: 'Assigned Bed',
    dischargedAtCol: 'Discharged At',
    admittedAtCol: 'Admitted At',
    guardianSummaryTitle: 'Pediatric Guardian Verification',
    guardianVerifiedSummary: 'Guardian ID & Signature Verified',
    guardianPendingSummary: 'Guardian Verification Pending',
    latestVitalsMedSummary: 'Latest Recorded Vitals & Medication Summary',
    recordedPrefix: 'Recorded:',
    bloodPressure: 'Blood Pressure',
    temperature: 'Temperature',
    pulseTitle: 'Pulse',
    spo2Title: 'SpO2',
    medicationCol: 'Medication',
    doseRouteCol: 'Dose / Route',
    scheduleCol: 'Schedule',
    statusCol: 'Status',
    givenWord: 'Given',
    scheduledDue: 'Scheduled / Due',
    billingClearanceStatus: 'Billing Clearance Status',
    clearedZeroBalance: 'CLEARED · 0 FCFA BALANCE DUE',
    balanceDueCaps: 'BALANCE DUE',
    attendingPhysicianSignOff: 'Attending Physician Sign-Off',
    wardNursingVerification: 'Ward Nursing Verification',
    shareDocDischarge: 'DISCHARGE SUMMARY',
    shareDocAdmission: 'ADMISSION SUMMARY / WRISTBAND',
    sharePatient: 'Patient',
    shareAgeSex: 'Age / Sex',
    shareAllergies: 'Allergies',
    shareWardBed: 'Ward / Bed',
    shareSpecialist: 'Admitting Specialist',
    shareWardDoctor: 'Ward General Doctor',
    shareAssignedNurse: 'Assigned Nurse',
    shareStatus: 'Status',
    printAuditLogsTitle: 'Document Print & Export Audit Log',
    noPrintLogsYet: 'No prints or PDF exports logged yet.',

    // AdminSetupScreen
    adminTitle: 'Admin Facility & Register Setup',
    adminSubtitle:
      "Configure the clinic's wards, rooms, beds, staff roster, and intake checklist to match physical paper registers.",
    loadSampleRegister: 'Seed Sample Clinic Register to Firestore',
    seedingBtn: 'Seeding Firestore...',
    seededFeedback: 'Sample clinic register synced to Firestore.',
    clearAll: 'Clear All',
    subTabWards: 'Wards & Mapping',
    subTabBeds: 'Rooms & Beds',
    subTabStaff: 'Nurses & Doctors',
    subTabChecklist: 'Intake Checklist',
    editWardEntry: 'Edit Ward Register Entry',
    addWardFromRegister: 'Add Ward from Register',
    registerWardName: 'Register Ward Name',
    wardNamePlaceholder: 'e.g. Pavillon Pédiatrique',
    registerCode: 'Register Code',
    dailyRateXaf: 'Daily Rate (XAF)',
    demographicRule: 'Demographic Rule',
    minAge: 'Min Age',
    maxAge: 'Max Age',
    noLimitPlaceholder: 'No limit',
    saveWard: 'Save Ward',
    addWard: 'Add Ward',
    configuredWards: 'Configured Wards',
    noWardsConfiguredMsg:
      'No wards configured. Add a ward or click "Seed Sample Clinic Register to Firestore".',
    ageWord: 'Age',
    editRoomBed: 'Edit Room / Bed',
    addRoomBed: 'Add Room & Bed',
    targetWard: 'Target Ward',
    noWardsOption: 'No wards configured',
    roomNameNumber: 'Room Name / Number',
    roomPlaceholder: 'e.g. Chambre 201',
    bedLabelTitle: 'Bed Label',
    bedLabelPlaceholder: 'e.g. Lit 201-C',
    paperRegisterTag: 'Paper Register Tag',
    initialStatus: 'Initial Status',
    saveBed: 'Save Bed',
    addBed: 'Add Bed',
    bedsInSelectedWard: 'Beds in Selected Ward',
    noBedsForWard: 'No beds configured for this ward yet.',
    editStaffMember: 'Edit Staff Member',
    addNurseOrDoctor: 'Add Nurse or Doctor',
    employeeCode: 'Employee Code',
    fullNameInput: 'Full Name',
    enterFullNamePlaceholder: 'Enter full name',
    roleLabel: 'Role',
    assignedWardLabel: 'Assigned Ward',
    allUnassignedOption: 'All / Unassigned',
    floatPoolAccessAll: 'Float Pool Nurse (Access All Wards)',
    saveStaff: 'Save Staff',
    addStaff: 'Add Staff',
    facilityStaffRoster: 'Facility Staff Roster',
    noStaffConfigured: 'No staff configured yet.',
    wardPrefix: 'Ward:',
    floatOnShort: 'Float ON',
    floatOffShort: 'Float OFF',
    editChecklistDoc: 'Edit Checklist Document',
    addChecklistDoc: 'Add Checklist Document',
    docLabelTitle: 'Document Label (Physical Intake Folder)',
    docLabelPlaceholder: "e.g. Billet d'Admission",
    registerFormCode: 'Register Form Code',
    allAdmissionsBtn: 'All Admissions',
    minorsOnlyBtn: 'Minors Only (<18)',
    saveDoc: 'Save Document',
    addDoc: 'Add Document',
    checklistTemplatesTitle: 'Admission Checklist Templates',
    noChecklistTemplates: 'No checklist documents configured yet.',
    reqMinorsOnly: 'Required for Minors (< 18) only',
    reqAllAdmissions: 'Required for All Admissions',
    optionalLabel: 'Optional',
    statusOn: 'ON',
    statusOff: 'OFF',
    deleteBtn: 'Delete',
    cannotDeleteWardWithBeds: 'Remove or reassign all beds in this ward before deleting it.',
    cannotDeleteOccupiedBed: 'Cannot delete an occupied bed. Discharge patient first.',
    maxAgeValidationError: 'Max Age must be greater than or equal to Min Age.',
    configSavedNotice: 'Register configuration updated.',
    configDeletedNotice: 'Entry removed from register.',

    // Firebase Auth, Sync & Patient Book / Visitor Finder
    authSubtitle: 'Inpatient Operations & Ward Ledger',
    authPersistenceTitle: 'Cloud Firestore + Offline Resilience',
    authPersistenceBody:
      'Sign in with your clinic Google account to sync beds, admissions, vitals, MAR charts, and register settings in real time with offline caching.',
    authSecurityHint: 'Verified identity & role-enforced Firestore rules',
    signInGoogleBtn: 'Sign in with Google',
    signingInBtn: 'Signing in...',
    signOutBtn: 'Sign Out',
    syncOnline: 'Online',
    syncOffline: 'Offline (Cached)',
    syncPending: 'Syncing...',
    tabPatientBook: 'Patient Book & Finder',
    digitalHospitalBookTitle: 'Digital Hospital Book',
    visitCodeLabel: 'Visit Code',
    bloodGroupLabel: 'Blood Group',
    assignedCareLocation: 'Assigned Care & Location',
    attendingMdShort: 'Attending MD',
    todaysMedSchedule: "Today's Medication Schedule",
    noMedScheduleYet: 'No medications scheduled yet for this patient.',
    takenLabel: 'Taken',
    nextPrefix: 'Next',
    visitorOptInEnabled: 'Visitor Lookup: Opted In',
    visitorOptInDisabled: 'Visitor Lookup: Hidden',
    saveA4SummaryPdf: 'Save A4 Summary PDF',
    visitorRoomFinderTitle: 'Visitor Room-Finder',
    visitorRoomFinderDesc:
      "Enter a patient's full name and visit code to view only their current ward, room, and visiting hours.",
    findPatientRoomBtn: 'Locate Patient Room',
    searchingBtn: 'Searching...',
    visitorLocationFound: 'Location Verified',
    visitingHoursOpen: 'Visiting Hours Open',
    visitingHoursClosed: 'Outside Visiting Hours',
    visitorLookupNotFound:
      'No active inpatient matched that name and visit code, or the patient opted out of visitor lookup.',
    visitorPrivacyShieldNote:
      'Privacy-safe lookup: medical history, allergies, medications, and billing details are never disclosed.',
    emptyWorkspaceTitle: 'Firestore Clinic Database Empty',
    emptyWorkspaceBody:
      'Seed the sample clinic register to Firestore in one click, or configure your clinic wards, beds, staff, and checklist templates manually in Admin Setup.',
    loadingWorkspaceMsg: 'Syncing Clinic Care records from Firestore...',
  },
  fr: {
    // Top bar & Navigation
    brandTitle: 'Clinic Care · Santé Plus',
    switchToLight: 'Passer au thème clair',
    switchToDark: 'Passer au thème sombre',
    lightLabel: 'Clair',
    darkLabel: 'Sombre',
    langAriaLabel: 'Choisir la langue',
    tabAdmissions: 'Admissions & Lits',
    tabWardMar: 'Soins MAR & Constantes',
    tabDischarge: 'Sortie & Facturation',
    tabDocuments: 'Impression & Documents',
    tabAdminSetup: 'Configuration Admin',
    admissionsQueue: "File d'Admission",
    newPatientBtn: 'Nouveau Patient',
    registerPatientTitle: 'Enregistrer un Nouveau Patient',
    patientSexLabel: 'Sexe',
    patientAgeLabel: 'Âge (ans)',
    patientWeightLabel: 'Poids (kg)',
    patientAllergiesLabel: 'Allergies (optionnel, séparées par virgule)',
    patientAllergiesPlaceholder: 'ex. Pénicilline, Latex',
    addToQueueBtn: 'Ajouter à la File',
    invalidPatientInput: 'Saisissez un nom valide, un âge (0–120) et un poids (> 0 kg).',
    statusAdmittedShort: 'Admis',
    statusDischargedShort: 'Sorti',

    // Common & Units
    yrs: 'ans',
    yrShort: 'a',
    female: 'Féminin',
    male: 'Masculin',
    femaleShort: 'F',
    maleShort: 'M',
    perDay: 'FCFA/jour',
    fcfa: 'FCFA',
    unassigned: 'Non assigné',
    pending: 'En attente',
    verified: 'Vérifié',
    active: 'Actif',
    inactive: 'Inactif',
    edit: 'Modifier',
    cancel: 'Annuler',
    yes: 'Oui',
    no: 'Non',

    // Status labels
    bedAvailable: 'DISPONIBLE',
    bedOccupied: 'OCCUPÉ',
    bedCleaning: 'NETTOYAGE',
    bedMaintenance: 'MAINTENANCE',
    bedSelected: 'SÉLECTIONNÉ',
    bedAssigned: 'ATTRIBUÉ',
    admPendingDocs: 'PIÈCES EN ATTENTE',
    admAdmitted: 'HOSPITALISÉ',
    admDischarged: 'SORTI',

    // DemographicWardRouter
    emptyConfigTitle: 'Aucun Service ou Lit Configuré',
    emptyConfigBody:
      "Configurez les services, numéros de chambre et lits de votre clinique dans Configuration Admin — ou chargez le registre exemple — pour attribuer des lits.",
    goToAdminSetup: 'Aller à Config Admin',
    noEligibleWard: 'Aucun Service Éligible Configuré',
    selectWard: 'Choisir le Service',
    showingAvailable: 'Disponibles Affichés',
    availableOnly: 'Disponibles Uniquement',
    availableCountSuffix: 'Disponible(s)',
    noMatchingBedsPrefix: 'Aucun lit correspondant configuré dans',
    showAllBeds: 'Afficher Tous les Lits',
    addBedsInAdmin: 'Ajouter des Lits (Admin)',
    assignedBed: 'Lit Attribué',
    selectedBed: 'Lit Sélectionné',
    detailsBtn: 'Détails',
    checklistBtn: 'Dossier',
    markCleanBtn: 'Marquer Propre',

    // AdmissionGatePanel
    admissionGate: "Contrôle d'Admission",
    selectAvailableBedFirst: "Sélectionnez d'abord un lit disponible dans un service éligible.",
    changeBed: 'Changer',
    admittingSpecialist: 'Spécialiste Admettant',
    wardGeneralDoctor: 'Médecin de Salle',
    assignedNurse: 'Infirmier(ère) Assigné(e)',
    noActiveSpecialists: 'Aucun spécialiste actif',
    noActiveGps: 'Aucun médecin généraliste actif',
    noActiveNurses: 'Aucun(e) infirmier(ère) actif(ve)',
    selectStaffOption: 'Choisir...',
    admissionChecklistTitle: "Liste des Pièces d'Admission",
    noChecklistConfigured: 'Aucune pièce configurée dans Configuration Admin.',
    pediatricGuardianGate: 'Contrôle Tuteur Pédiatrique (-18 ans)',
    guardianName: 'Nom du Tuteur',
    guardianNamePlaceholder: 'Saisir le nom du parent ou tuteur légal',
    guardianIdVerified: "Pièce d'Identité Vérifiée",
    signatureCaptured: 'Signature Recueillie',
    bedLockedSuffix: 'Lit Bloqué',
    finalizeAdmissionCta: "Valider l'Admission & Bloquer le Lit",

    // WardMarVitalsBoard
    noAdmittedTitle: 'Aucun Patient Hospitalisé',
    noAdmittedBody:
      "Validez d'abord une admission pour commencer la saisie des constantes et du traitement.",
    noActiveWardNursesTitle: 'Aucun Infirmier de Service Actif',
    noActiveWardNursesBody:
      'Ajoutez un(e) infirmier(ère) de service actif(ve) dans Configuration Admin pour accéder au MAR.',
    activeWardNurse: 'Infirmier(ère) en Service',
    floatPool: 'Équipe Volante',
    noWardAssigned: 'Aucun Service Assigné',
    floatNurseOn: 'Volant : ACTIF',
    floatNurseOff: 'Volant : INACTIF',
    admittedPatients: 'Patients Hospitalisés',
    activeCountSuffix: 'Actif(s)',
    lockedLabel: 'Verrouillé',
    dueCountSuffix: 'À donner',
    wardLockedTitle: '403 Service Verrouillé : Saisie Restreinte',
    wardLockedAssignedTo: 'est affecté(e) au service',
    wardLockedAdmittedIn: 'est hospitalisé(e) dans',
    breakGlassPlaceholder: "Motif du déblocage d'urgence",
    breakGlassUnlock: "Déblocage d'Urgence",
    breakGlassActivePrefix: "Déblocage d'Urgence Actif :",
    vitalsLogger: 'Relevé des Constantes',
    lastRecorded: 'Dernier relevé :',
    bpLabel: 'TA (mmHg)',
    tempLabel: 'Temp (°C)',
    pulseLabel: 'Pouls (bpm)',
    spo2Label: 'SpO2 (%)',
    weightLabel: 'Poids (kg)',
    vitalsSavedAt: 'Constantes enregistrées à',
    vitalsUpdateHint: 'Mettre à jour les mesures et enregistrer au dossier.',
    vitalsValidationError: 'Saisissez une TA valide, temp (30–45°C), pouls (20–250), SpO2 (50–100%) et poids (> 0 kg).',
    vitalsHistoryCount: 'Relevés enregistrés :',
    saveVitals: 'Enregistrer Constantes',
    marTitle: "Fiche d'Administration des Médicaments (MAR)",
    addMedBtn: 'Ajouter Médicament',
    medNameLabel: 'Nom du Médicament',
    medNamePlaceholder: 'ex. Ceftriaxone',
    medDoseLabel: 'Dose',
    medDosePlaceholder: 'ex. 500 mg',
    medRouteLabel: 'Voie',
    medTimeLabel: 'Heure',
    addToMarBtn: 'Ajouter au MAR',
    pediatricWeightCheck: 'Contrôle Poids Pédiatrique :',
    maxParacetamol: 'Paracétamol Max',
    perDoseSuffix: 'mg/prise',
    routeLabel: 'Voie :',
    scheduledLabel: 'Prévu :',
    administeredAt: 'Administré',
    signedPrefix: 'Signé :',
    dueBadge: 'À donner',
    administerBtn: 'Administrer',

    // BillingGatedDischargePanel
    noActiveAdmissionsTitle: 'Aucune Hospitalisation Active',
    noActiveAdmissionsBody:
      "Admettez d'abord un patient avant de traiter la validation de sortie.",
    inpatientDischarge: 'Sortie Hospitalisation',
    dischargedCleaningPill: 'Sorti · Nettoyage',
    billingClearedPill: 'Facturation Soldée',
    dueShortPrefix: 'Dû :',
    bedStatusPrefix: 'Lit :',
    billingInsuranceClearance: 'Validation Facturation & Assurance',
    revertUnpaid: 'Revenir au Solde Impayé',
    simulateClearance: 'Valider Assurance',
    recordFullPayment: 'Encaisser Paiement Total',
    dischargeCompletedTitle: 'Sortie Validée',
    dischargeBlockedTitle: 'Sortie Bloquée : Solde Impayé',
    dischargeBlockedBodyBefore: 'Un solde impayé de',
    dischargeBlockedBodyAfter:
      "subsiste sans validation d'assurance. Réglez le solde ou validez la prise en charge avant la sortie.",
    billingClearedReadyTitle: 'Facturation Soldée · Prêt pour la Sortie',
    totalInpatientCharges: "Total Frais d'Hospitalisation",
    insuranceCovered: 'Part Assurance',
    insuranceCleared: 'Assurance Validée',
    balanceDue: 'Solde à Payer',
    openDischargePreview: 'Ouvrir le Résumé de Sortie & Aperçu',
    markBedCleanAvailable: 'Marquer Lit Propre (Prêt pour Admission)',
    bedMarkedAvailableMsg: 'Le lit est nettoyé et disponible pour de nouvelles admissions.',
    completeDischarge: 'Valider la Sortie',
    markedDischarged: 'Dossier marqué',
    transitionedTo: 'passé en',
    andBed: 'et le lit',
    balanceClearedMsg: 'Solde réglé. La validation marquera le dossier',
    andMoveBed: 'et passera le lit',
    toWord: 'en',

    // DocumentPrintPreview
    noRecordsToPreview: 'Aucun dossier patient disponible pour aperçu.',
    patientRecordLabel: 'Dossier Patient',
    wristbandViewTab: 'Bracelet Patient',
    a4SummaryViewTab: 'Résumé Clinique A4',
    shareBtn: 'Partager',
    sharedFeedback: 'Partagé',
    copiedFeedback: 'Copié dans le presse-papiers',
    readyFeedback: 'Prêt à partager',
    cancelledFeedback: 'Partage annulé',
    printPreviewBtn: 'Imprimer',
    printA4Btn: 'Imprimer A4',
    printWristbandBtn: 'Imprimer Bracelet',
    downloadPdfBtn: 'Télécharger PDF',
    pdfDownloadedFeedback: 'PDF téléchargé',
    printSandboxFallbackMsg:
      "L'aperçu intégré a bloqué l'impression navigateur — le PDF imprimable a été téléchargé à la place.",
    wristbandSubtitle: "Bracelet d'Identification Patient",
    patientNameCaps: 'NOM DU PATIENT',
    ageSexLabel: 'Âge / Sexe :',
    wardBedLabel: 'Service / Lit :',
    admittingShort: 'Spécialiste :',
    wardMdShort: 'Méd. Salle :',
    mrnCaps: 'N° DOSSIER MÉDICAL',
    allergiesCaps: 'ALLERGIES :',
    noneReportedCaps: 'AUCUNE SIGNALÉE',
    noKnownAllergies: 'Aucune allergie connue',
    a4BrandHeader: 'CLINIC CARE · POLYCLINIQUE SANTÉ PLUS',
    a4DischargeTitle: 'Compte Rendu de Sortie Clinique',
    a4AdmissionTitle: "Fiche d'Admission Clinique",
    a4Subtitle: "Département d'Hospitalisation (IPD) · Dossier Médical Officiel",
    statusPrefix: 'Statut :',
    patientDemographics: 'Identité du Patient',
    fullNameLabel: 'Nom Complet',
    ageSexCol: 'Âge / Sexe',
    dobLabel: 'Date de Naissance',
    weightCol: 'Poids',
    allergiesCol: 'Allergies',
    wardPlacementCareTeam: 'Affectation & Équipe Soignante',
    assignedWardCol: 'Service Assigné',
    pendingWard: 'Service en attente',
    assignedBedCol: 'Lit Assigné',
    dischargedAtCol: 'Sorti le',
    admittedAtCol: 'Admis le',
    guardianSummaryTitle: 'Contrôle Tuteur Pédiatrique',
    guardianVerifiedSummary: 'Pièce & Signature du Tuteur Vérifiées',
    guardianPendingSummary: 'Vérification du Tuteur en Attente',
    latestVitalsMedSummary: 'Dernières Constantes & Résumé Thérapeutique',
    recordedPrefix: 'Relevé :',
    bloodPressure: 'Tension Artérielle',
    temperature: 'Température',
    pulseTitle: 'Pouls',
    spo2Title: 'SpO2',
    medicationCol: 'Médicament',
    doseRouteCol: 'Dose / Voie',
    scheduleCol: 'Horaire',
    statusCol: 'Statut',
    givenWord: 'Administré',
    scheduledDue: 'Prévu / À donner',
    billingClearanceStatus: 'Statut de Facturation',
    clearedZeroBalance: 'SOLDÉ · 0 FCFA RESTANT DÛ',
    balanceDueCaps: 'SOLDE DÛ',
    attendingPhysicianSignOff: 'Visa Médecin Traitant',
    wardNursingVerification: 'Visa Infirmier(ère) de Service',
    shareDocDischarge: 'COMPTE RENDU DE SORTIE',
    shareDocAdmission: "FICHE D'ADMISSION / BRACELET",
    sharePatient: 'Patient',
    shareAgeSex: 'Âge / Sexe',
    shareAllergies: 'Allergies',
    shareWardBed: 'Service / Lit',
    shareSpecialist: 'Spécialiste Admettant',
    shareWardDoctor: 'Médecin de Salle',
    shareAssignedNurse: 'Infirmier(ère) Assigné(e)',
    shareStatus: 'Statut',
    printAuditLogsTitle: 'Journal des Impressions & Exports PDF',
    noPrintLogsYet: 'Aucune impression ni export PDF enregistré.',

    // AdminSetupScreen
    adminTitle: 'Configuration Admin · Registre Clinique',
    adminSubtitle:
      'Configurez les services, chambres, lits, personnel et pièces administratives selon les registres papier de la clinique.',
    loadSampleRegister: 'Initialiser le Registre dans Firestore',
    seedingBtn: 'Synchronisation Firestore...',
    seededFeedback: 'Registre exemple synchronisé dans Firestore.',
    clearAll: 'Tout Effacer',
    subTabWards: 'Services & Règles',
    subTabBeds: 'Chambres & Lits',
    subTabStaff: 'Infirmiers & Médecins',
    subTabChecklist: "Dossier d'Admission",
    editWardEntry: 'Modifier le Service',
    addWardFromRegister: 'Ajouter un Service du Registre',
    registerWardName: 'Nom du Service (Registre)',
    wardNamePlaceholder: 'ex. Pavillon Pédiatrique',
    registerCode: 'Code Registre',
    dailyRateXaf: 'Tarif Jour (FCFA)',
    demographicRule: 'Règle Démographique',
    minAge: 'Âge Min',
    maxAge: 'Âge Max',
    noLimitPlaceholder: 'Sans limite',
    saveWard: 'Enregistrer Service',
    addWard: 'Ajouter Service',
    configuredWards: 'Services Configurés',
    noWardsConfiguredMsg:
      'Aucun service configuré. Ajoutez un service ou cliquez sur « Initialiser le Registre dans Firestore ».',
    ageWord: 'Âge',
    editRoomBed: 'Modifier Chambre / Lit',
    addRoomBed: 'Ajouter Chambre & Lit',
    targetWard: 'Service Cible',
    noWardsOption: 'Aucun service configuré',
    roomNameNumber: 'Nom / N° de Chambre',
    roomPlaceholder: 'ex. Chambre 201',
    bedLabelTitle: 'Libellé du Lit',
    bedLabelPlaceholder: 'ex. Lit 201-C',
    paperRegisterTag: 'Repère Registre Papier',
    initialStatus: 'Statut Initial',
    saveBed: 'Enregistrer Lit',
    addBed: 'Ajouter Lit',
    bedsInSelectedWard: 'Lits du Service Sélectionné',
    noBedsForWard: 'Aucun lit configuré pour ce service.',
    editStaffMember: 'Modifier Membre du Personnel',
    addNurseOrDoctor: 'Ajouter Infirmier ou Médecin',
    employeeCode: 'Matricule',
    fullNameInput: 'Nom Complet',
    enterFullNamePlaceholder: 'Saisir le nom complet',
    roleLabel: 'Fonction',
    assignedWardLabel: 'Service Affecté',
    allUnassignedOption: 'Tous / Non assigné',
    floatPoolAccessAll: 'Équipe Volante (Accès Tous Services)',
    saveStaff: 'Enregistrer Personnel',
    addStaff: 'Ajouter Personnel',
    facilityStaffRoster: 'Répertoire du Personnel',
    noStaffConfigured: 'Aucun personnel configuré.',
    wardPrefix: 'Service :',
    floatOnShort: 'Volant ACTIF',
    floatOffShort: 'Volant INACTIF',
    editChecklistDoc: 'Modifier Pièce du Dossier',
    addChecklistDoc: "Ajouter Pièce d'Admission",
    docLabelTitle: 'Libellé du Document (Chemise Physique)',
    docLabelPlaceholder: "ex. Billet d'Admission",
    registerFormCode: 'Code Formulaire',
    allAdmissionsBtn: 'Toutes Admissions',
    minorsOnlyBtn: 'Mineurs (<18 ans)',
    saveDoc: 'Enregistrer Pièce',
    addDoc: 'Ajouter Pièce',
    checklistTemplatesTitle: "Modèles de Pièces d'Admission",
    noChecklistTemplates: "Aucune pièce d'admission configurée.",
    reqMinorsOnly: 'Requis uniquement pour les mineurs (< 18 ans)',
    reqAllAdmissions: 'Requis pour toutes les admissions',
    optionalLabel: 'Optionnel',
    statusOn: 'ACTIF',
    statusOff: 'INACTIF',
    deleteBtn: 'Supprimer',
    cannotDeleteWardWithBeds: 'Supprimez ou réaffectez tous les lits de ce service avant de le supprimer.',
    cannotDeleteOccupiedBed: 'Impossible de supprimer un lit occupé. Validez d’abord la sortie.',
    maxAgeValidationError: 'L’âge max doit être supérieur ou égal à l’âge min.',
    configSavedNotice: 'Configuration du registre mise à jour.',
    configDeletedNotice: 'Élément supprimé du registre.',

    // Firebase Auth, Sync & Patient Book / Visitor Finder
    authSubtitle: 'Hospitalisation & Registre de Salle',
    authPersistenceTitle: 'Cloud Firestore + Mode Hors-Ligne',
    authPersistenceBody:
      'Connectez-vous avec votre compte Google clinique pour synchroniser en temps réel les lits, admissions, constantes, fiches MAR et paramètres avec cache hors-ligne.',
    authSecurityHint: 'Identité vérifiée & règles Firestore sécurisées',
    signInGoogleBtn: 'Se connecter avec Google',
    signingInBtn: 'Connexion...',
    signOutBtn: 'Déconnexion',
    syncOnline: 'En ligne',
    syncOffline: 'Hors-ligne (Cache)',
    syncPending: 'Synchro...',
    tabPatientBook: 'Carnet & Localisation',
    digitalHospitalBookTitle: 'Carnet Hospitalier Numérique',
    visitCodeLabel: 'Code Visite',
    bloodGroupLabel: 'Groupe Sanguin',
    assignedCareLocation: 'Soins & Chambre Assignée',
    attendingMdShort: 'Médecin Référent',
    todaysMedSchedule: 'Traitements du Jour',
    noMedScheduleYet: 'Aucun traitement programmé pour ce patient.',
    takenLabel: 'Pris',
    nextPrefix: 'Prochain',
    visitorOptInEnabled: 'Recherche Visiteur : Activée',
    visitorOptInDisabled: 'Recherche Visiteur : Masquée',
    saveA4SummaryPdf: 'Télécharger Résumé A4 PDF',
    visitorRoomFinderTitle: 'Localisation Visiteur',
    visitorRoomFinderDesc:
      'Saisissez le nom complet et le code visite du patient pour afficher uniquement son service, sa chambre et les heures de visite.',
    findPatientRoomBtn: 'Trouver la Chambre',
    searchingBtn: 'Recherche...',
    visitorLocationFound: 'Chambre Localisée',
    visitingHoursOpen: 'Visites Ouvertes',
    visitingHoursClosed: 'Hors Heures de Visite',
    visitorLookupNotFound:
      'Aucun patient hospitalisé correspondant ou recherche visiteur désactivée par le patient.',
    visitorPrivacyShieldNote:
      'Confidentialité garantie : antécédents, allergies, médicaments et facturation ne sont jamais divulgués.',
    emptyWorkspaceTitle: 'Base Firestore Clinique Vide',
    emptyWorkspaceBody:
      'Initialisez le registre exemple dans Firestore en un clic, ou configurez vos services, lits, personnels et pièces manuellement dans Configuration Admin.',
    loadingWorkspaceMsg: 'Synchronisation des dossiers Clinic Care depuis Firestore...',
  },
} as const;

export type TranslationDict = { [K in keyof typeof TRANSLATIONS.en]: string };

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDict;
  translateBedStatus: (status: BedStatus) => string;
  translateAdmissionStatus: (status: AdmissionStatus) => string;
  translateDemographicRule: (rule: DemographicRule) => string;
  translateStaffRole: (role: StaffRole) => string;
  translateLockReason: (
    ward: WardConfig,
    patient: Pick<Patient, 'age' | 'sex'>
  ) => string | undefined;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t: TranslationDict = TRANSLATIONS[language];

  const translateBedStatus = (status: BedStatus): string => {
    switch (status) {
      case 'AVAILABLE':
        return t.bedAvailable;
      case 'OCCUPIED':
        return t.bedOccupied;
      case 'CLEANING':
        return t.bedCleaning;
      case 'MAINTENANCE':
        return t.bedMaintenance;
    }
  };

  const translateAdmissionStatus = (status: AdmissionStatus): string => {
    switch (status) {
      case 'PENDING_DOCS':
        return t.admPendingDocs;
      case 'ADMITTED':
        return t.admAdmitted;
      case 'DISCHARGED':
        return t.admDischarged;
    }
  };

  const translateDemographicRule = (rule: DemographicRule): string => {
    if (language === 'en') return rule;
    switch (rule) {
      case 'PEDIATRIC':
        return 'PÉDIATRIE';
      case 'MALE':
        return 'HOMMES';
      case 'FEMALE':
        return 'FEMMES';
      case 'MATERNITY':
        return 'MATERNITÉ';
    }
  };

  const translateStaffRole = (role: StaffRole): string => {
    if (language === 'en') {
      switch (role) {
        case 'WARD_NURSE':
          return 'Ward Nurse';
        case 'TRIAGE_NURSE':
          return 'Triage Nurse';
        case 'GENERAL_DOCTOR':
          return 'General Doctor';
        case 'SPECIALIST':
          return 'Specialist';
        case 'RECEPTION':
          return 'Reception';
        case 'ADMIN':
          return 'Admin';
      }
    }
    switch (role) {
      case 'WARD_NURSE':
        return 'Infirmier(ère) de Salle';
      case 'TRIAGE_NURSE':
        return 'Infirmier(ère) de Tri';
      case 'GENERAL_DOCTOR':
        return 'Médecin Généraliste';
      case 'SPECIALIST':
        return 'Médecin Spécialiste';
      case 'RECEPTION':
        return 'Accueil / Réception';
      case 'ADMIN':
        return 'Administrateur';
    }
  };

  const translateLockReason = (
    ward: WardConfig,
    patient: Pick<Patient, 'age' | 'sex'>
  ): string | undefined => {
    const { age, sex } = patient;
    if (age < 18) {
      if (ward.demographicRule !== 'PEDIATRIC') {
        return language === 'fr'
          ? `Moins de 18 ans (${translateDemographicRule(ward.demographicRule)} verrouillé)`
          : `Under 18 (${ward.demographicRule} locked)`;
      }
      if (age < ward.minAge || (ward.maxAge !== null && age > ward.maxAge)) {
        return language === 'fr'
          ? `Tranche d'âge ${ward.minAge}–${ward.maxAge ?? '+'} ans`
          : `Age range ${ward.minAge}–${ward.maxAge ?? '+'} yrs`;
      }
      return undefined;
    }

    if (ward.demographicRule === 'PEDIATRIC') {
      return language === 'fr' ? 'Réservé aux moins de 18 ans' : 'Under 18 only';
    }
    if (sex === 'MALE' && ward.demographicRule !== 'MALE') {
      return language === 'fr'
        ? 'Réservé aux patientes (F)'
        : 'Female patients only';
    }
    if (
      sex === 'FEMALE' &&
      ward.demographicRule !== 'FEMALE' &&
      ward.demographicRule !== 'MATERNITY'
    ) {
      return language === 'fr'
        ? 'Réservé aux patients (M)'
        : 'Male patients only';
    }
    if (age < ward.minAge || (ward.maxAge !== null && age > ward.maxAge)) {
      return language === 'fr'
        ? `Tranche d'âge ${ward.minAge}–${ward.maxAge ?? '+'} ans`
        : `Age range ${ward.minAge}–${ward.maxAge ?? '+'} yrs`;
    }
    return undefined;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        translateBedStatus,
        translateAdmissionStatus,
        translateDemographicRule,
        translateStaffRole,
        translateLockReason,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
