import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CloudOff,
  Database,
  Languages,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import { AdminSetupScreen } from './components/AdminSetupScreen';
import { AuthGate } from './components/AuthGate';
import {
  BillingGatedDischargePanel,
  type DischargeCandidateEntry,
} from './components/BillingGatedDischargePanel';
import { DemographicWardRouter } from './components/DemographicWardRouter';
import {
  type DocumentPreviewMode,
  DocumentPrintPreview,
  type PrintablePatientEntry,
} from './components/DocumentPrintPreview';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PatientBookVisitorFinder } from './components/PatientBookVisitorFinder';
import {
  type AdmittedPatientEntry,
  WardMarVitalsBoard,
} from './components/WardMarVitalsBoard';
import {
  ClinicConfigProvider,
  useClinicConfig,
} from './context/ClinicConfigContext';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { createDefaultBillingClearance } from './data/seedData';
import {
  dischargePatientTransaction,
  finalizeAdmissionTransaction,
  logDocumentPrintRecord,
  registerPatientAndAdmission,
  saveMarVitals,
  subscribeCollection,
  updateAdmissionBilling,
  updateAdmissionPrep,
  updateMarMedications,
} from './firebase/clinicService';
import { FIRESTORE_COLLECTIONS } from './firebase/collections';
import { THEME_CLASSES } from './theme';
import type {
  Admission,
  BillingClearance,
  DocumentPrintRecord,
  Patient,
  PatientSex,
  WardMarChart,
  WardMarMedication,
} from './types/track3';

type ActiveWorkspaceTab =
  | 'ADMISSIONS'
  | 'WARD_MAR'
  | 'DISCHARGE'
  | 'DOCUMENTS'
  | 'PATIENT_BOOK'
  | 'ADMIN_SETUP';

function AppContent() {
  const {
    user,
    syncStatus,
    reportPendingWrites,
    signOutUser,
  } = useFirebase();
  const {
    wards,
    beds,
    staff,
    checklistTemplates,
    loadingConfig,
    seeding,
    updateBedStatus,
    loadSampleRegisterSetup,
  } = useClinicConfig();
  const { language, setLanguage, t } = useLanguage();

  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('ADMISSIONS');
  const [printAdmissionId, setPrintAdmissionId] = useState<string>('');
  const [printMode, setPrintMode] = useState<DocumentPreviewMode>('WRISTBAND');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [marCharts, setMarCharts] = useState<WardMarChart[]>([]);
  const [printLogs, setPrintLogs] = useState<DocumentPrintRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeMrn, setActiveMrn] = useState<string>('');
  const [showNewPatientForm, setShowNewPatientForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newSex, setNewSex] = useState<PatientSex>('FEMALE');
  const [newWeight, setNewWeight] = useState('');
  const [newAllergies, setNewAllergies] = useState('');
  const [newPatientError, setNewPatientError] = useState<string | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    if (!user) {
      setPatients([]);
      setAdmissions([]);
      setMarCharts([]);
      setPrintLogs([]);
      setLoadingRecords(false);
      return;
    }

    setLoadingRecords(true);
    let patientsLoaded = false;
    let admissionsLoaded = false;
    let chartsLoaded = false;
    let printsLoaded = false;

    const checkDone = () => {
      if (patientsLoaded && admissionsLoaded && chartsLoaded && printsLoaded) {
        setLoadingRecords(false);
      }
    };

    const unsubPatients = subscribeCollection<Patient>(
      FIRESTORE_COLLECTIONS.PATIENTS,
      user,
      (items, pending) => {
        setPatients([...items].sort((a, b) => a.mrn.localeCompare(b.mrn)));
        reportPendingWrites(pending);
        patientsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubAdmissions = subscribeCollection<Admission>(
      FIRESTORE_COLLECTIONS.ADMISSIONS,
      user,
      (items, pending) => {
        setAdmissions(
          [...items].sort((a, b) => a.admissionId.localeCompare(b.admissionId))
        );
        reportPendingWrites(pending);
        admissionsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubCharts = subscribeCollection<WardMarChart>(
      FIRESTORE_COLLECTIONS.WARD_MAR_CHARTS,
      user,
      (items, pending) => {
        setMarCharts(
          [...items].sort((a, b) => a.chartId.localeCompare(b.chartId))
        );
        reportPendingWrites(pending);
        chartsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubPrints = subscribeCollection<DocumentPrintRecord>(
      FIRESTORE_COLLECTIONS.DOCUMENTS_PRINTS,
      user,
      (items, pending) => {
        setPrintLogs(
          [...items].sort((a, b) => b.printedAt.localeCompare(a.printedAt))
        );
        reportPendingWrites(pending);
        printsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    return () => {
      unsubPatients();
      unsubAdmissions();
      unsubCharts();
      unsubPrints();
    };
  }, [reportPendingWrites, user]);

  const activeWardNurses = useMemo(
    () => staff.filter((s) => s.isActive && s.role === 'WARD_NURSE'),
    [staff]
  );

  const [activeNurseId, setActiveNurseId] = useState<string>(
    activeWardNurses[0]?.staffId ?? ''
  );

  useEffect(() => {
    if (
      activeWardNurses.length > 0 &&
      !activeWardNurses.some((n) => n.staffId === activeNurseId)
    ) {
      setActiveNurseId(activeWardNurses[0].staffId);
    }
  }, [activeNurseId, activeWardNurses]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const queuePatients = useMemo(() => {
    const rank = (mrn: string) => {
      const adm = admissions.find((a) => a.mrn === mrn);
      if (!adm || adm.admissionStatus === 'PENDING_DOCS') return 0;
      if (adm.admissionStatus === 'ADMITTED') return 1;
      return 2;
    };
    return [...patients].sort((a, b) => {
      const diff = rank(a.mrn) - rank(b.mrn);
      return diff !== 0 ? diff : a.mrn.localeCompare(b.mrn);
    });
  }, [admissions, patients]);

  useEffect(() => {
    if (
      queuePatients.length > 0 &&
      !queuePatients.some((p) => p.mrn === activeMrn)
    ) {
      setActiveMrn(queuePatients[0].mrn);
    }
  }, [activeMrn, queuePatients]);

  const activePatient =
    queuePatients.find((p) => p.mrn === activeMrn) ?? queuePatients[0];

  const activeAdmission = activePatient
    ? admissions.find((a) => a.mrn === activePatient.mrn) ?? admissions[0]
    : undefined;

  const activeDocMap = activeAdmission?.docVerifications ?? {};

  const billingClearances: BillingClearance[] = useMemo(() => {
    return admissions.map((adm) => {
      const bed = adm.bedId
        ? beds.find((b) => b.bedId === adm.bedId)
        : undefined;
      const ward = bed ? wards.find((w) => w.wardId === bed.wardId) : undefined;
      const fallback = createDefaultBillingClearance(
        adm.admissionId,
        ward?.dailyBedRateXaf ?? 30000
      );
      return {
        admissionId: adm.admissionId,
        totalAmountXaf: adm.totalAmountXaf ?? fallback.totalAmountXaf,
        insuranceCoveredXaf:
          adm.insuranceCoveredXaf ?? fallback.insuranceCoveredXaf,
        balanceDueXaf: adm.balanceDueXaf ?? fallback.balanceDueXaf,
        originalBalanceDueXaf:
          adm.originalBalanceDueXaf ??
          adm.balanceDueXaf ??
          fallback.originalBalanceDueXaf,
        insuranceCleared: adm.insuranceCleared ?? false,
      };
    });
  }, [admissions, beds, wards]);

  const admittedEntries: AdmittedPatientEntry[] = useMemo(() => {
    return admissions
      .filter((a) => a.admissionStatus === 'ADMITTED' && a.bedId)
      .map((adm) => {
        const patient = patients.find((p) => p.mrn === adm.mrn);
        const bed = beds.find((b) => b.bedId === adm.bedId);
        const ward = bed ? wards.find((w) => w.wardId === bed.wardId) : undefined;
        const chart = marCharts.find((c) => c.admissionId === adm.admissionId);
        if (!patient || !bed || !ward || !chart) return null;
        return { patient, admission: adm, bed, ward, chart };
      })
      .filter((item): item is AdmittedPatientEntry => Boolean(item));
  }, [admissions, beds, marCharts, patients, wards]);

  const dischargeEntries: DischargeCandidateEntry[] = useMemo(() => {
    return admissions
      .filter(
        (a) =>
          (a.admissionStatus === 'ADMITTED' ||
            a.admissionStatus === 'DISCHARGED') &&
          a.bedId
      )
      .map((adm) => {
        const patient = patients.find((p) => p.mrn === adm.mrn);
        const bed = beds.find((b) => b.bedId === adm.bedId);
        const ward = bed ? wards.find((w) => w.wardId === bed.wardId) : undefined;
        const billing = billingClearances.find(
          (b) => b.admissionId === adm.admissionId
        );
        if (!patient || !bed || !ward || !billing) return null;
        return { patient, admission: adm, bed, ward, billing };
      })
      .filter((item): item is DischargeCandidateEntry => Boolean(item));
  }, [admissions, beds, billingClearances, patients, wards]);

  const printableEntries: PrintablePatientEntry[] = useMemo(() => {
    const list = admissions.reduce<PrintablePatientEntry[]>((acc, adm) => {
      const patient = patients.find((p) => p.mrn === adm.mrn);
      if (!patient) return acc;
      const bed = adm.bedId
        ? beds.find((b) => b.bedId === adm.bedId) ?? null
        : null;
      const ward = bed
        ? wards.find((w) => w.wardId === bed.wardId) ?? null
        : null;
      const chart = marCharts.find((c) => c.admissionId === adm.admissionId);
      const billing = billingClearances.find(
        (b) => b.admissionId === adm.admissionId
      );
      acc.push({ patient, admission: adm, bed, ward, chart, billing });
      return acc;
    }, []);

    return list.sort((a, b) => {
      const rank = (status: Admission['admissionStatus']) =>
        status === 'ADMITTED' ? 0 : status === 'DISCHARGED' ? 1 : 2;
      return rank(a.admission.admissionStatus) - rank(b.admission.admissionStatus);
    });
  }, [admissions, beds, billingClearances, marCharts, patients, wards]);

  const handleSelectBed = (bedId: string | null) => {
    if (!activeAdmission || activeAdmission.admissionStatus !== 'PENDING_DOCS') {
      return;
    }
    setActionError(null);
    void updateAdmissionPrep(activeAdmission.admissionId, { bedId }).catch(
      setAsyncError
    );
  };

  const handleToggleDocument = (templateId: string) => {
    if (!activeAdmission || activeAdmission.admissionStatus !== 'PENDING_DOCS') {
      return;
    }
    setActionError(null);
    const currentDocs = activeAdmission.docVerifications ?? {};
    const nextDocs = {
      ...currentDocs,
      [templateId]: !currentDocs[templateId],
    };
    void updateAdmissionPrep(activeAdmission.admissionId, {
      docVerifications: nextDocs,
    }).catch(setAsyncError);
  };

  const handleUpdateCareTeam = (patch: {
    admittingSpecialistId?: string;
    wardGenDoctorId?: string;
    assignedNurseId?: string;
  }) => {
    if (!activeAdmission || activeAdmission.admissionStatus !== 'PENDING_DOCS') {
      return;
    }
    void updateAdmissionPrep(activeAdmission.admissionId, patch).catch(
      setAsyncError
    );
  };

  const handleUpdateGuardian = (patch: {
    guardianName?: string;
    guardianIdVerified?: boolean;
    guardianSignatureCaptured?: boolean;
  }) => {
    if (!activeAdmission || activeAdmission.admissionStatus !== 'PENDING_DOCS') {
      return;
    }
    void updateAdmissionPrep(activeAdmission.admissionId, patch).catch(
      setAsyncError
    );
  };

  const handleFinalizeAdmission = () => {
    if (
      !activeAdmission ||
      !activePatient ||
      activeAdmission.admissionStatus !== 'PENDING_DOCS' ||
      !activeAdmission.bedId
    ) {
      return;
    }

    const targetBedId = activeAdmission.bedId;
    const targetBed = beds.find((b) => b.bedId === targetBedId);
    if (!targetBed || targetBed.status !== 'AVAILABLE') {
      return;
    }
    const targetWard = wards.find((w) => w.wardId === targetBed.wardId);
    if (!targetWard) {
      return;
    }

    setActionError(null);
    void finalizeAdmissionTransaction({
      admissionId: activeAdmission.admissionId,
      bedId: targetBedId,
      patient: activePatient,
      ward: targetWard,
      checklistTemplates,
      activeNurseId,
    }).catch((err: unknown) => {
      if (
        err instanceof Error &&
        [
          'CHECKLIST_INCOMPLETE',
          'GUARDIAN_VERIFICATION_REQUIRED',
          'BED_NOT_AVAILABLE',
          'ADMISSION_ALREADY_FINALIZED',
        ].includes(err.message)
      ) {
        setActionError(err.message);
      } else if (err instanceof Error) {
        setAsyncError(err);
      }
    });
  };

  const handleRegisterPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const trimmedName = newName.trim();
    const parsedAge = Number.parseInt(newAge, 10);
    const parsedWeight = Number.parseFloat(newWeight);

    if (
      !trimmedName ||
      !Number.isFinite(parsedAge) ||
      parsedAge < 0 ||
      parsedAge > 120 ||
      !Number.isFinite(parsedWeight) ||
      parsedWeight <= 0
    ) {
      setNewPatientError(t.invalidPatientInput);
      return;
    }

    const suffix = `${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(
      10 + Math.random() * 89
    )}`;
    const mrn = `CC-2026-${suffix}`;
    const admissionId = `ADM-2026-${suffix}`;
    const birthYear = new Date().getFullYear() - parsedAge;
    const dob = `${birthYear}-01-15`;
    const allergies = newAllergies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const defaultSpecialist =
      staff.find((s) => s.isActive && s.role === 'SPECIALIST')?.staffId ?? '';
    const defaultGp =
      staff.find((s) => s.isActive && s.role === 'GENERAL_DOCTOR')?.staffId ?? '';
    const defaultNurse =
      staff.find((s) => s.isActive && s.role === 'WARD_NURSE')?.staffId ?? '';

    const newPatient: Patient = {
      mrn,
      fullName: trimmedName,
      dob,
      age: parsedAge,
      sex: newSex,
      bloodGroup: 'O+',
      allergies,
      weightKg: parsedWeight,
      visitCode: `SP-${suffix.slice(-4)}`,
      visitorLookupOptIn: true,
    };

    const newAdmission: Admission = {
      admissionId,
      mrn,
      consultId: `CON-${suffix}`,
      bedId: null,
      admittingSpecialistId: defaultSpecialist,
      wardGenDoctorId: defaultGp,
      assignedNurseId: defaultNurse,
      guardianIdVerified: false,
      guardianSignatureCaptured: false,
      docVerifications: {},
      admissionStatus: 'PENDING_DOCS',
    };

    void registerPatientAndAdmission(user, newPatient, newAdmission)
      .then(() => {
        setActiveMrn(mrn);
        setNewName('');
        setNewAge('');
        setNewSex('FEMALE');
        setNewWeight('');
        setNewAllergies('');
        setNewPatientError(null);
        setShowNewPatientForm(false);
      })
      .catch(setAsyncError);
  };

  const handleSaveVitals = (
    admissionId: string,
    vitals: WardMarChart['vitals']
  ) => {
    const chart = marCharts.find((c) => c.admissionId === admissionId);
    const adm = admissions.find((a) => a.admissionId === admissionId);
    if (!chart || !adm) return;

    void saveMarVitals({
      chartId: chart.chartId,
      mrn: adm.mrn,
      nurseId: activeNurseId || chart.nurseId,
      vitals,
      vitalsHistory: chart.vitalsHistory ?? [chart.vitals],
    }).catch(setAsyncError);
  };

  const handleAddMedication = (
    admissionId: string,
    medication: Omit<WardMarMedication, 'medId' | 'status'>
  ) => {
    const chart = marCharts.find((c) => c.admissionId === admissionId);
    if (!chart) return;

    const medId = `med-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 5)}`;

    const nextMeds: WardMarMedication[] = [
      ...chart.medications,
      { ...medication, medId, status: 'DUE' },
    ];

    void updateMarMedications({
      chartId: chart.chartId,
      nurseId: activeNurseId || chart.nurseId,
      medications: nextMeds,
    }).catch(setAsyncError);
  };

  const handleAdministerMedication = (
    admissionId: string,
    medId: string,
    nurseStaffId: string
  ) => {
    const chart = marCharts.find((c) => c.admissionId === admissionId);
    if (!chart) return;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const nextMeds: WardMarMedication[] = chart.medications.map((m) =>
      m.medId === medId
        ? {
            ...m,
            status: 'GIVEN',
            givenAt: nowTime,
            signedByStaffId: nurseStaffId,
          }
        : m
    );

    void updateMarMedications({
      chartId: chart.chartId,
      nurseId: nurseStaffId,
      medications: nextMeds,
    }).catch(setAsyncError);
  };

  const handleToggleBillingClearance = (admissionId: string) => {
    const b = billingClearances.find((item) => item.admissionId === admissionId);
    if (!b) return;

    const wasCleared = b.balanceDueXaf === 0 || b.insuranceCleared;
    if (wasCleared) {
      const restoredBalance =
        b.balanceDueXaf === 0
          ? b.originalBalanceDueXaf ??
            Math.max(0, b.totalAmountXaf - b.insuranceCoveredXaf)
          : b.balanceDueXaf;
      void updateAdmissionBilling(admissionId, {
        insuranceCleared: false,
        billingCleared: restoredBalance === 0,
        balanceDueXaf: restoredBalance,
      }).catch(setAsyncError);
    } else {
      void updateAdmissionBilling(admissionId, {
        originalBalanceDueXaf: b.originalBalanceDueXaf ?? b.balanceDueXaf,
        insuranceCleared: true,
        billingCleared: true,
      }).catch(setAsyncError);
    }
  };

  const handleRecordFullPayment = (admissionId: string) => {
    const b = billingClearances.find((item) => item.admissionId === admissionId);
    if (!b) return;

    void updateAdmissionBilling(admissionId, {
      originalBalanceDueXaf: b.originalBalanceDueXaf ?? b.balanceDueXaf,
      balanceDueXaf: 0,
      billingCleared: true,
    }).catch(setAsyncError);
  };

  const handleMarkBedClean = (bedId: string) => {
    updateBedStatus(bedId, 'AVAILABLE');
  };

  const handleCompleteDischarge = (admissionId: string) => {
    setActionError(null);
    void dischargePatientTransaction(admissionId).catch((err: unknown) => {
      if (
        err instanceof Error &&
        ['DISCHARGE_BLOCKED_BILLING', 'ADMISSION_NOT_ADMITTED'].includes(
          err.message
        )
      ) {
        setActionError(err.message);
      } else if (err instanceof Error) {
        setAsyncError(err);
      }
    });
  };

  const handleOpenPrintPreview = (admissionId: string) => {
    setPrintAdmissionId(admissionId);
    setPrintMode('A4_SUMMARY');
    setActiveTab('DOCUMENTS');
  };

  const handleLogDocumentPrint = (
    admissionId: string,
    mrn: string,
    type: 'WRISTBAND' | 'A4_SUMMARY'
  ) => {
    if (!user) return;
    void logDocumentPrintRecord(user, {
      admissionId,
      mrn,
      type,
      printedByStaffId: activeNurseId || user.email || user.uid,
    }).catch(setAsyncError);
  };

  const isLoading = loadingConfig || loadingRecords;

  return (
    <div className={THEME_CLASSES.canvas}>
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#101C36]/95 backdrop-blur-md border-b border-[#D6E4FF] dark:border-[#223866]">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/1796328784098_d8aae61a.jpg"
              alt={t.brandTitle}
              className="w-9 h-9 rounded-[10px] object-cover border border-[#D6E4FF] dark:border-[#223866] bg-white shrink-0"
            />
            <span className="font-display text-[15px] sm:text-lg font-bold tracking-tight text-[#0B1B36] dark:text-white whitespace-nowrap truncate">
              {t.brandTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Real-time Sync Status Pill */}
            <span
              title={
                syncStatus.lastSyncedAt
                  ? `${t.syncOnline} · ${syncStatus.lastSyncedAt}`
                  : t.syncOnline
              }
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${
                !syncStatus.isOnline
                  ? 'bg-[#FFF1F0] dark:bg-[#3B1215]/70 border-[#FF4D4F]/60 text-[#B91C1C] dark:text-[#FCA5A5]'
                  : syncStatus.hasPendingWrites
                    ? 'bg-[#FFFBEB] dark:bg-[#332409] border-[#F59E0B]/60 text-[#92400E] dark:text-[#FCD34D]'
                    : 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-[#16A34A]/45 text-[#15803D] dark:text-[#6EE7B7]'
              }`}
            >
              {!syncStatus.isOnline ? (
                <>
                  <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.syncOffline}</span>
                </>
              ) : syncStatus.hasPendingWrites ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{t.syncPending}</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.syncOnline}</span>
                </>
              )}
            </span>

            {/* Language Switcher */}
            <div
              role="group"
              aria-label={t.langAriaLabel}
              className="inline-flex items-center p-1 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] shrink-0"
            >
              <Languages
                className="hidden sm:block w-3.5 h-3.5 text-[#526484] dark:text-[#9AB0D4] ml-2 mr-1 shrink-0"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[34px] px-2.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                  language === 'en'
                    ? 'bg-[#1668DC] text-white'
                    : 'text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                Eng
              </button>
              <button
                type="button"
                onClick={() => setLanguage('fr')}
                aria-pressed={language === 'fr'}
                className={`min-h-[34px] px-2.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                  language === 'fr'
                    ? 'bg-[#1668DC] text-white'
                    : 'text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                Fre
              </button>
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? t.switchToLight : t.switchToDark}
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-[#0B1B36] dark:text-white hover:border-[#1668DC] inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC]"
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t.lightLabel}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t.darkLabel}</span>
                </>
              )}
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={user?.email ?? t.signOutBtn}
              aria-label={t.signOutBtn}
              className="min-h-[42px] px-2.5 sm:px-3 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#FF4D4F] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC]"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.signOutBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="print-main max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 flex flex-col gap-5">
        {/* Workspace Navigation Tabs */}
        <nav
          aria-label="Ward Modules"
          className="no-print flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
        >
          <button
            type="button"
            onClick={() => setActiveTab('ADMISSIONS')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'ADMISSIONS'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            {t.tabAdmissions}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('WARD_MAR')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'WARD_MAR'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            <span>{t.tabWardMar}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                activeTab === 'WARD_MAR'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
              }`}
            >
              {admittedEntries.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DISCHARGE')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'DISCHARGE'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            <span>{t.tabDischarge}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DOCUMENTS')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'DOCUMENTS'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            <span>{t.tabDocuments}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PATIENT_BOOK')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'PATIENT_BOOK'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.tabPatientBook}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ADMIN_SETUP')}
            className={`min-h-[44px] px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
              activeTab === 'ADMIN_SETUP'
                ? 'bg-[#1668DC] text-white'
                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.tabAdminSetup}</span>
          </button>
        </nav>

        {actionError && (
          <div
            role="alert"
            className="no-print p-3 rounded-[12px] bg-[#FFF1F0] dark:bg-[#3B1215]/80 border border-[#FF4D4F] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{actionError}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label={t.cancel}
              className="cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {isLoading && activeTab !== 'ADMIN_SETUP' ? (
          <section className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-3`}>
            <Loader2
              className="w-7 h-7 text-[#1668DC] animate-spin"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.loadingWorkspaceMsg}
            </p>
          </section>
        ) : (
          <>
            {activeTab === 'ADMISSIONS' && (
              <>
                <section
                  aria-label="Admissions Queue"
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4] whitespace-nowrap">
                      {t.admissionsQueue}
                    </span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                      {queuePatients.map((p) => {
                        const active = activePatient && p.mrn === activePatient.mrn;
                        const adm = admissions.find((a) => a.mrn === p.mrn);
                        const status = adm?.admissionStatus ?? 'PENDING_DOCS';
                        return (
                          <button
                            key={p.mrn}
                            type="button"
                            onClick={() => setActiveMrn(p.mrn)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                              active
                                ? 'bg-[#1668DC] text-white'
                                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC] hover:text-[#0B1B36] dark:hover:text-white'
                            }`}
                          >
                            <span>{p.fullName}</span>
                            {status !== 'PENDING_DOCS' && (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : status === 'ADMITTED'
                                      ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
                                      : 'bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9]'
                                }`}
                              >
                                {status === 'ADMITTED'
                                  ? t.statusAdmittedShort
                                  : t.statusDischargedShort}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          setShowNewPatientForm((prev) => !prev);
                          setNewPatientError(null);
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#EBF3FF] dark:bg-[#17274A] border border-[#1668DC]/40 text-[#1668DC] dark:text-[#93C5FD] hover:bg-[#1668DC] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.newPatientBtn}</span>
                      </button>
                    </div>
                  </div>

                  {showNewPatientForm && (
                    <form
                      onSubmit={handleRegisterPatient}
                      className={`${THEME_CLASSES.card} p-4 flex flex-col gap-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                          {t.registerPatientTitle}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setShowNewPatientForm(false)}
                          aria-label={t.cancel}
                          className="text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <label className="flex flex-col gap-1 sm:col-span-4">
                          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                            {t.fullNameInput}
                          </span>
                          <input
                            type="text"
                            required
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder={t.enterFullNamePlaceholder}
                            className="min-h-[42px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
                          />
                        </label>

                        <label className="flex flex-col gap-1 sm:col-span-2">
                          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                            {t.patientAgeLabel}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={120}
                            required
                            value={newAge}
                            onChange={(e) => setNewAge(e.target.value)}
                            className="min-h-[42px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white tabular-nums"
                          />
                        </label>

                        <label className="flex flex-col gap-1 sm:col-span-2">
                          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                            {t.patientSexLabel}
                          </span>
                          <select
                            value={newSex}
                            onChange={(e) => setNewSex(e.target.value as PatientSex)}
                            className="min-h-[42px] px-2.5 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white"
                          >
                            <option value="FEMALE">{t.female}</option>
                            <option value="MALE">{t.male}</option>
                          </select>
                        </label>

                        <label className="flex flex-col gap-1 sm:col-span-2">
                          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                            {t.patientWeightLabel}
                          </span>
                          <input
                            type="number"
                            step="0.1"
                            min={0.5}
                            required
                            value={newWeight}
                            onChange={(e) => setNewWeight(e.target.value)}
                            className="min-h-[42px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white tabular-nums"
                          />
                        </label>

                        <button
                          type="submit"
                          className={`${THEME_CLASSES.primaryButton} sm:col-span-2 cursor-pointer whitespace-nowrap`}
                        >
                          {t.addToQueueBtn}
                        </button>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                          {t.patientAllergiesLabel}
                        </span>
                        <input
                          type="text"
                          value={newAllergies}
                          onChange={(e) => setNewAllergies(e.target.value)}
                          placeholder={t.patientAllergiesPlaceholder}
                          className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs text-[#0B1B36] dark:text-white"
                        />
                      </label>

                      {newPatientError && (
                        <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                          {newPatientError}
                        </p>
                      )}
                    </form>
                  )}
                </section>

                {!activePatient || !activeAdmission ? (
                  <section
                    className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-3`}
                  >
                    <Database
                      className="w-8 h-8 text-[#1668DC]"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                      {t.emptyWorkspaceTitle}
                    </h2>
                    <p className="text-sm text-[#526484] dark:text-[#9AB0D4] max-w-lg">
                      {t.emptyWorkspaceBody}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={() => void loadSampleRegisterSetup()}
                        className={`${THEME_CLASSES.primaryButton} cursor-pointer disabled:opacity-60`}
                      >
                        <Database className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {seeding ? t.seedingBtn : t.loadSampleRegister}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('ADMIN_SETUP')}
                        className={`${THEME_CLASSES.secondaryButton} cursor-pointer`}
                      >
                        <Settings className="w-4 h-4" aria-hidden="true" />
                        <span>{t.goToAdminSetup}</span>
                      </button>
                    </div>
                  </section>
                ) : (
                  <DemographicWardRouter
                    patient={activePatient}
                    admission={activeAdmission}
                    docVerifications={activeDocMap}
                    onSelectBed={handleSelectBed}
                    onToggleDocument={handleToggleDocument}
                    onUpdateCareTeam={handleUpdateCareTeam}
                    onUpdateGuardian={handleUpdateGuardian}
                    onFinalizeAdmission={handleFinalizeAdmission}
                    onNavigateToAdmin={() => setActiveTab('ADMIN_SETUP')}
                  />
                )}
              </>
            )}

            {activeTab === 'WARD_MAR' && (
              <WardMarVitalsBoard
                admittedEntries={admittedEntries}
                activeNurseId={activeNurseId}
                onSelectNurse={setActiveNurseId}
                onSaveVitals={handleSaveVitals}
                onAdministerMedication={handleAdministerMedication}
                onAddMedication={handleAddMedication}
              />
            )}

            {activeTab === 'DISCHARGE' && (
              <BillingGatedDischargePanel
                entries={dischargeEntries}
                onToggleBillingClearance={handleToggleBillingClearance}
                onRecordFullPayment={handleRecordFullPayment}
                onCompleteDischarge={handleCompleteDischarge}
                onMarkBedClean={handleMarkBedClean}
                onOpenPrintPreview={handleOpenPrintPreview}
              />
            )}

            {activeTab === 'DOCUMENTS' && (
              <DocumentPrintPreview
                entries={printableEntries}
                initialAdmissionId={printAdmissionId}
                initialMode={printMode}
                printLogs={printLogs}
                onLogDocumentPrint={handleLogDocumentPrint}
              />
            )}

            {activeTab === 'PATIENT_BOOK' && (
              <PatientBookVisitorFinder
                patients={patients}
                admissions={admissions}
                marCharts={marCharts}
                billingClearances={billingClearances}
              />
            )}
          </>
        )}

        {activeTab === 'ADMIN_SETUP' && <AdminSetupScreen />}
      </main>
    </div>
  );
}

function AppContentWrapper() {
  const { user, authReady } = useFirebase();
  const { t } = useLanguage();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F0F5FF] dark:bg-[#080F1E] flex flex-col items-center justify-center p-4 gap-3">
        <Loader2
          className="w-8 h-8 text-[#1668DC] animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-[#526484] dark:text-[#9AB0D4]">
          {t.loadingWorkspaceMsg}
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return <AppContent />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <FirebaseProvider>
          <ClinicConfigProvider>
            <AppContentWrapper />
          </ClinicConfigProvider>
        </FirebaseProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
