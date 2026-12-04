import React, { useEffect, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useFirebase } from '../context/FirebaseContext';
import { useLanguage } from '../context/LanguageContext';
import {
  logDocumentPrintRecord,
  lookupVisitorLocation,
  updatePatientOptIn,
} from '../firebase/clinicService';
import { THEME_CLASSES } from '../theme';
import type {
  Admission,
  BedConfig,
  BillingClearance,
  Patient,
  VisitorLocationResult,
  WardConfig,
  WardMarChart,
} from '../types/track3';
import { downloadA4SummaryPdf } from '../utils/pdfExport';

export interface PatientBookVisitorFinderProps {
  patients: Patient[];
  admissions: Admission[];
  marCharts: WardMarChart[];
  billingClearances: BillingClearance[];
}

export const PatientBookVisitorFinder: React.FC<
  PatientBookVisitorFinderProps
> = ({ patients, admissions, marCharts, billingClearances }) => {
  const { user } = useFirebase();
  const { wards, beds, staff } = useClinicConfig();
  const {
    language,
    t,
    translateAdmissionStatus,
    translateBedStatus,
  } = useLanguage();

  const [selectedMrn, setSelectedMrn] = useState<string>(
    patients[0]?.mrn ?? ''
  );
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [optInSaving, setOptInSaving] = useState(false);

  // Visitor Room-Finder form state
  const [visitorName, setVisitorName] = useState('');
  const [visitorCode, setVisitorCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupResult, setLookupResult] =
    useState<VisitorLocationResult | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (patients.length > 0 && !patients.some((p) => p.mrn === selectedMrn)) {
      setSelectedMrn(patients[0].mrn);
    }
  }, [patients, selectedMrn]);

  const activePatient =
    patients.find((p) => p.mrn === selectedMrn) ?? patients[0] ?? null;

  const activeAdmission = activePatient
    ? admissions.find((a) => a.mrn === activePatient.mrn) ?? null
    : null;

  const activeBed: BedConfig | null =
    activeAdmission?.bedId
      ? beds.find((b) => b.bedId === activeAdmission.bedId) ?? null
      : null;

  const activeWard: WardConfig | null = activeBed
    ? wards.find((w) => w.wardId === activeBed.wardId) ?? null
    : null;

  const activeChart = activeAdmission
    ? marCharts.find((c) => c.admissionId === activeAdmission.admissionId)
    : undefined;

  const activeBilling = activeAdmission
    ? billingClearances.find(
        (b) => b.admissionId === activeAdmission.admissionId
      )
    : undefined;

  const doctorName = activeAdmission
    ? staff.find((s) => s.staffId === activeAdmission.admittingSpecialistId)
        ?.fullName ??
      staff.find((s) => s.staffId === activeAdmission.wardGenDoctorId)
        ?.fullName ??
      t.unassigned
    : t.unassigned;

  const nurseName = activeAdmission
    ? staff.find((s) => s.staffId === activeAdmission.assignedNurseId)
        ?.fullName ?? t.unassigned
    : t.unassigned;

  const handleToggleOptIn = async () => {
    if (!activePatient) return;
    setOptInSaving(true);
    try {
      await updatePatientOptIn(
        activePatient.mrn,
        !activePatient.visitorLookupOptIn
      );
    } finally {
      setOptInSaving(false);
    }
  };

  const handleDownloadBookSummary = async () => {
    if (!activePatient || !activeAdmission) return;
    downloadA4SummaryPdf({
      patient: activePatient,
      admission: activeAdmission,
      bed: activeBed,
      ward: activeWard,
      chart: activeChart,
      billing: activeBilling,
      staff,
      language,
      t,
      translateAdmissionStatus,
      translateBedStatus,
    });
    if (user) {
      await logDocumentPrintRecord(user, {
        admissionId: activeAdmission.admissionId,
        mrn: activePatient.mrn,
        type: 'A4_SUMMARY',
        printedByStaffId:
          activeAdmission.assignedNurseId || user.email || user.uid,
      });
    }
    setPdfNotice(t.pdfDownloadedFeedback);
    window.setTimeout(() => setPdfNotice(null), 2600);
  };

  const handleVisitorSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !visitorName.trim() || !visitorCode.trim()) return;
    setSearching(true);
    try {
      const result = await lookupVisitorLocation(
        user,
        { fullName: visitorName, visitCode: visitorCode },
        wards,
        beds
      );
      setLookupResult(result);
      setHasSearched(true);
    } finally {
      setSearching(false);
    }
  };

  if (!activePatient) {
    return (
      <section className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-2`}>
        <BookOpen className="w-7 h-7 text-[#1668DC]" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
          {t.noRecordsToPreview}
        </h2>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-10">
      {/* Left 7 Cols: Patient Digital Hospital Book */}
      <section
        aria-label="Patient Digital Hospital Book"
        className="lg:col-span-7 flex flex-col gap-4"
      >
        <div className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col gap-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
              <h1 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                {t.digitalHospitalBookTitle}
              </h1>
            </div>

            <select
              aria-label={t.patientRecordLabel}
              value={activePatient.mrn}
              onChange={(e) => setSelectedMrn(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
            >
              {patients.map((p) => (
                <option key={p.mrn} value={p.mrn}>
                  {p.fullName} ({p.mrn})
                </option>
              ))}
            </select>
          </div>

          {/* Digital Medical ID Card (Electric Blue -> Aqua Cyan Gradient) */}
          <div className="rounded-[16px] p-5 bg-gradient-to-br from-[#1668DC] to-[#00687B] text-white shadow-md flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-[#E6FAFD] uppercase">
                  {t.digitalHospitalBookTitle}
                </span>
                <h2 className="font-display text-xl font-bold text-white mt-0.5">
                  {activePatient.fullName}
                </h2>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs font-mono text-[#EBF3FF] tabular-nums">
                  <span>MRN: {activePatient.mrn}</span>
                  <span>·</span>
                  <span>
                    {t.visitCodeLabel}: {activePatient.visitCode}
                  </span>
                </div>
              </div>

              {/* Compact SVG Identification Emblem */}
              <div
                className="bg-white p-1.5 rounded-[8px] shrink-0"
                aria-label="MRN Verification Code"
              >
                <svg width="42" height="42" viewBox="0 0 44 44" fill="none">
                  <rect
                    x="2"
                    y="2"
                    width="14"
                    height="14"
                    stroke="#0B1B36"
                    strokeWidth="3"
                  />
                  <rect x="6" y="6" width="6" height="6" fill="#0B1B36" />
                  <rect
                    x="28"
                    y="2"
                    width="14"
                    height="14"
                    stroke="#0B1B36"
                    strokeWidth="3"
                  />
                  <rect x="32" y="6" width="6" height="6" fill="#0B1B36" />
                  <rect
                    x="2"
                    y="28"
                    width="14"
                    height="14"
                    stroke="#0B1B36"
                    strokeWidth="3"
                  />
                  <rect x="6" y="32" width="6" height="6" fill="#0B1B36" />
                  <rect x="20" y="20" width="6" height="6" fill="#0B1B36" />
                  <rect x="28" y="28" width="6" height="6" fill="#0B1B36" />
                  <rect x="36" y="36" width="6" height="6" fill="#0B1B36" />
                  <rect x="20" y="8" width="4" height="8" fill="#0B1B36" />
                </svg>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/25 text-xs">
              <div>
                <span className="block text-[#E6FAFD]">{t.bloodGroupLabel}</span>
                <strong className="font-mono text-sm font-bold">
                  {activePatient.bloodGroup}
                </strong>
              </div>
              <div>
                <span className="block text-[#E6FAFD]">{t.allergiesCol}</span>
                <strong className="text-sm font-bold">
                  {activePatient.allergies.length > 0
                    ? activePatient.allergies.join(', ')
                    : t.noKnownAllergies}
                </strong>
              </div>
              <div>
                <span className="block text-[#E6FAFD]">{t.statusCol}</span>
                <strong className="text-sm font-bold">
                  {activeAdmission
                    ? translateAdmissionStatus(activeAdmission.admissionStatus)
                    : t.pending}
                </strong>
              </div>
            </div>
          </div>

          {/* Assigned Care & Location Card */}
          <div className={`${THEME_CLASSES.subCard} p-4 flex flex-col gap-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                {t.assignedCareLocation}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9] text-xs font-semibold">
                {activeBed
                  ? `${activeBed.roomLabel} · ${activeBed.bedLabel}`
                  : t.unassigned}
              </span>
            </div>
            <p className="text-xs text-[#526484] dark:text-[#9AB0D4]">
              {activeWard
                ? `${activeWard.displayName} (${activeWard.registerCode})`
                : t.pendingWard}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] flex items-center gap-2.5">
                <Stethoscope
                  className="w-4 h-4 text-[#1668DC] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#526484] dark:text-[#9AB0D4]">
                    {t.attendingMdShort}
                  </span>
                  <span className="text-xs font-bold text-[#0B1B36] dark:text-white truncate block">
                    {doctorName}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] flex items-center gap-2.5">
                <UserCheck
                  className="w-4 h-4 text-[#00687B] dark:text-[#67E8F9] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#526484] dark:text-[#9AB0D4]">
                    {t.assignedNurse}
                  </span>
                  <span className="text-xs font-bold text-[#0B1B36] dark:text-white truncate block">
                    {nurseName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Medication Schedule */}
          <div className={`${THEME_CLASSES.subCard} p-4 flex flex-col gap-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white inline-flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                {t.todaysMedSchedule}
              </span>
              <span className="text-xs font-semibold text-[#1668DC] dark:text-[#93C5FD]">
                {activeChart?.medications.length ?? 0} {t.activeCountSuffix}
              </span>
            </div>

            {!activeChart || activeChart.medications.length === 0 ? (
              <p className="text-xs text-[#526484] dark:text-[#9AB0D4]">
                {t.noMedScheduleYet}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {activeChart.medications.map((med) => {
                  const isGiven = med.status === 'GIVEN';
                  return (
                    <div
                      key={med.medId}
                      className="p-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[#0B1B36] dark:text-white block truncate">
                          {med.name} ({med.dose})
                        </span>
                        <span className="text-[11px] text-[#526484] dark:text-[#9AB0D4] tabular-nums">
                          {med.route} · {med.scheduledTime}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                          isGiven
                            ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
                            : 'bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D]'
                        }`}
                      >
                        {isGiven
                          ? `${t.takenLabel} ${med.givenAt ?? ''}`
                          : `${t.nextPrefix} ${med.scheduledTime}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Privacy Opt-In & Read-Only Verified Summary Download */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={optInSaving}
              onClick={handleToggleOptIn}
              aria-pressed={activePatient.visitorLookupOptIn}
              className={`min-h-[42px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                activePatient.visitorLookupOptIn
                  ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-[#16A34A]/45 text-[#15803D] dark:text-[#6EE7B7]'
                  : 'bg-[#FFF1F0] dark:bg-[#3B1215]/70 border-[#FF4D4F]/60 text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              {activePatient.visitorLookupOptIn ? (
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {activePatient.visitorLookupOptIn
                  ? t.visitorOptInEnabled
                  : t.visitorOptInDisabled}
              </span>
            </button>

            <button
              type="button"
              disabled={!activeAdmission}
              onClick={handleDownloadBookSummary}
              className={`${THEME_CLASSES.primaryButton} cursor-pointer disabled:opacity-50`}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{pdfNotice ?? t.saveA4SummaryPdf}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right 5 Cols: Privacy-Safe Visitor Room-Finder */}
      <aside
        aria-label="Visitor Room-Finder"
        className={`${THEME_CLASSES.card} lg:col-span-5 p-4 sm:p-5 flex flex-col gap-4`}
      >
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#00B8D9]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
            {t.visitorRoomFinderTitle}
          </h2>
        </div>

        <p className="text-xs text-[#526484] dark:text-[#9AB0D4]">
          {t.visitorRoomFinderDesc}
        </p>

        <form onSubmit={handleVisitorSearch} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.fullNameInput}
            </span>
            <input
              type="text"
              required
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Amina Mbarga / Koffi Ndongo"
              className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.visitCodeLabel}
            </span>
            <input
              type="text"
              required
              value={visitorCode}
              onChange={(e) => setVisitorCode(e.target.value)}
              placeholder="SP-839P"
              className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white uppercase"
            />
          </label>

          <button
            type="submit"
            disabled={searching}
            className={`${THEME_CLASSES.primaryButton} w-full cursor-pointer disabled:opacity-60`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{searching ? t.searchingBtn : t.findPatientRoomBtn}</span>
          </button>
        </form>

        {hasSearched && lookupResult && (
          lookupResult.found ? (
            <div className="p-4 rounded-[12px] bg-[#E6FAFD] dark:bg-[#0B2D38] border border-[#00B8D9]/50 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00687B] dark:text-[#67E8F9]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {t.visitorLocationFound}
                </span>
                <span className="font-mono text-xs font-bold text-[#0B1B36] dark:text-white">
                  {lookupResult.registerTag}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1 text-sm text-[#0B1B36] dark:text-white">
                <div className="flex items-center gap-2 font-display font-bold">
                  <BedDouble className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                  <span>
                    {lookupResult.wardDisplayName} ({lookupResult.wardRegisterCode})
                  </span>
                </div>
                <span className="text-xs font-semibold pl-6">
                  {lookupResult.roomLabel} · {lookupResult.bedLabel}
                </span>
              </div>

              <div className="pt-2 border-t border-[#00B8D9]/30 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-[#00687B] dark:text-[#67E8F9]">
                  <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                  {lookupResult.visitingHoursWindow}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    lookupResult.visitingHoursOpen
                      ? 'bg-[#ECFDF3] text-[#15803D]'
                      : 'bg-[#FFFBEB] text-[#92400E]'
                  }`}
                >
                  {lookupResult.visitingHoursOpen
                    ? t.visitingHoursOpen
                    : t.visitingHoursClosed}
                </span>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="p-4 rounded-[12px] bg-[#FFFBEB] dark:bg-[#332409] border border-[#F59E0B]/60 text-xs font-semibold text-[#92400E] dark:text-[#FCD34D] flex items-start gap-2"
            >
              <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.visitorLookupNotFound}</span>
            </div>
          )
        )}

        <div className={`${THEME_CLASSES.subCard} p-3 flex items-start gap-2 text-[11px] text-[#526484] dark:text-[#9AB0D4]`}>
          <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.visitorPrivacyShieldNote}</span>
        </div>
      </aside>
    </div>
  );
};
