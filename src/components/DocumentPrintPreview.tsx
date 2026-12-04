import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  Share2,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useLanguage } from '../context/LanguageContext';
import { THEME_CLASSES } from '../theme';
import type {
  Admission,
  BedConfig,
  BillingClearance,
  DocumentPrintRecord,
  Patient,
  WardConfig,
  WardMarChart,
} from '../types/track3';
import {
  downloadA4SummaryPdf,
  downloadWristbandPdf,
  formatLocalizedTimestamp,
  triggerPrintOrFallback,
} from '../utils/pdfExport';

export interface PrintablePatientEntry {
  patient: Patient;
  admission: Admission;
  bed: BedConfig | null;
  ward: WardConfig | null;
  chart?: WardMarChart;
  billing?: BillingClearance;
}

export type DocumentPreviewMode = 'WRISTBAND' | 'A4_SUMMARY';

export interface DocumentPrintPreviewProps {
  entries: PrintablePatientEntry[];
  initialAdmissionId?: string;
  initialMode?: DocumentPreviewMode;
  printLogs?: DocumentPrintRecord[];
  onLogDocumentPrint?: (
    admissionId: string,
    mrn: string,
    type: 'WRISTBAND' | 'A4_SUMMARY'
  ) => void;
}

export const DocumentPrintPreview: React.FC<DocumentPrintPreviewProps> = ({
  entries,
  initialAdmissionId,
  initialMode = 'WRISTBAND',
  printLogs = [],
  onLogDocumentPrint,
}) => {
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>(
    initialAdmissionId || entries[0]?.admission.admissionId || ''
  );
  const [mode, setMode] = useState<DocumentPreviewMode>(initialMode);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  useEffect(() => {
    if (
      initialAdmissionId &&
      entries.some((e) => e.admission.admissionId === initialAdmissionId)
    ) {
      setSelectedAdmissionId(initialAdmissionId);
    }
  }, [entries, initialAdmissionId]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, initialAdmissionId]);

  useEffect(() => {
    if (
      entries.length > 0 &&
      !entries.some((e) => e.admission.admissionId === selectedAdmissionId)
    ) {
      setSelectedAdmissionId(entries[0].admission.admissionId);
    }
  }, [entries, selectedAdmissionId]);

  const { staff } = useClinicConfig();
  const { language, t, translateAdmissionStatus, translateBedStatus } =
    useLanguage();

  const activeEntry =
    entries.find((e) => e.admission.admissionId === selectedAdmissionId) ??
    entries[0];

  if (!activeEntry) {
    return (
      <section className={`${THEME_CLASSES.card} p-8 text-center`}>
        <p className="text-sm text-[#526484] dark:text-[#9AB0D4]">
          {t.noRecordsToPreview}
        </p>
      </section>
    );
  }

  const { patient, admission, bed, ward, chart, billing } = activeEntry;
  const isDischarged = admission.admissionStatus === 'DISCHARGED';
  const isMinor = patient.age < 18;
  const allergyText =
    patient.allergies.length > 0
      ? patient.allergies.join(', ')
      : t.noKnownAllergies;

  const specialistName =
    staff.find((s) => s.staffId === admission.admittingSpecialistId)?.fullName ??
    t.unassigned;
  const genDoctorName =
    staff.find((s) => s.staffId === admission.wardGenDoctorId)?.fullName ??
    t.unassigned;
  const assignedNurseName =
    staff.find((s) => s.staffId === admission.assignedNurseId)?.fullName ??
    t.unassigned;

  const exportPayload = {
    patient,
    admission,
    bed,
    ward,
    chart,
    billing,
    staff,
    language,
    t,
    translateAdmissionStatus,
    translateBedStatus,
  };

  const handleDownloadPdf = () => {
    setPrintNotice(null);
    if (mode === 'A4_SUMMARY') {
      downloadA4SummaryPdf(exportPayload);
    } else {
      downloadWristbandPdf(exportPayload);
    }
    onLogDocumentPrint?.(admission.admissionId, patient.mrn, mode);
    setPdfFeedback(t.pdfDownloadedFeedback);
    window.setTimeout(() => setPdfFeedback(null), 2600);
  };

  const handlePrint = () => {
    setPrintNotice(null);
    onLogDocumentPrint?.(admission.admissionId, patient.mrn, mode);
    triggerPrintOrFallback(mode, exportPayload, () => {
      setPrintNotice(t.printSandboxFallbackMsg);
      window.setTimeout(() => setPrintNotice(null), 5000);
    });
  };

  const handleShare = async () => {
    const wardBedLabel = ward
      ? `${ward.displayName} (${ward.registerCode})${bed ? ` · ${bed.roomLabel} · ${bed.bedLabel} (${bed.registerTag})` : ''}`
      : t.unassigned;

    const summaryText = [
      t.brandTitle,
      isDischarged ? t.shareDocDischarge : t.shareDocAdmission,
      `${t.sharePatient}: ${patient.fullName} (${patient.mrn})`,
      `${t.shareAgeSex}: ${patient.age} ${t.yrs} · ${patient.sex === 'FEMALE' ? t.female : t.male}`,
      `${t.shareAllergies}: ${allergyText}`,
      `${t.shareWardBed}: ${wardBedLabel}`,
      `${t.shareSpecialist}: ${specialistName}`,
      `${t.shareWardDoctor}: ${genDoctorName}`,
      `${t.shareAssignedNurse}: ${assignedNurseName}`,
      `${t.shareStatus}: ${translateAdmissionStatus(admission.admissionStatus)}`,
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${patient.fullName} (${patient.mrn}) — Clinic Care`,
          text: summaryText,
        });
        onLogDocumentPrint?.(admission.admissionId, patient.mrn, mode);
        setShareFeedback(t.sharedFeedback);
      } else if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(summaryText);
        onLogDocumentPrint?.(admission.admissionId, patient.mrn, mode);
        setShareFeedback(t.copiedFeedback);
      } else {
        setShareFeedback(t.readyFeedback);
      }
    } catch {
      setShareFeedback(t.cancelledFeedback);
    }

    window.setTimeout(() => setShareFeedback(null), 2600);
  };

  const guardianComplete =
    Boolean(admission.guardianName?.trim()) &&
    admission.guardianIdVerified &&
    admission.guardianSignatureCaptured;

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Controls Toolbar (hidden when printing) */}
      <section
        aria-label="Document Preview Controls"
        className={`${THEME_CLASSES.card} no-print p-4 sm:p-5 flex flex-col gap-3`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Patient Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <label
              htmlFor="print-patient-select"
              className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4] whitespace-nowrap"
            >
              {t.patientRecordLabel}
            </label>
            <select
              id="print-patient-select"
              value={activeEntry.admission.admissionId}
              onChange={(e) => setSelectedAdmissionId(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1668DC]"
            >
              {entries.map((entry) => (
                <option
                  key={entry.admission.admissionId}
                  value={entry.admission.admissionId}
                >
                  {entry.patient.fullName} ({entry.patient.mrn}) ·{' '}
                  {translateAdmissionStatus(entry.admission.admissionStatus)}
                </option>
              ))}
            </select>
          </div>

          {/* Mode Toggle + Share / Download PDF / Print Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Document View Mode"
              className="inline-flex p-1 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'WRISTBAND'}
                onClick={() => setMode('WRISTBAND')}
                className={`min-h-[40px] px-3 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'WRISTBAND'
                    ? 'bg-[#1668DC] text-white'
                    : 'text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.wristbandViewTab}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'A4_SUMMARY'}
                onClick={() => setMode('A4_SUMMARY')}
                className={`min-h-[40px] px-3 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'A4_SUMMARY'
                    ? 'bg-[#1668DC] text-white'
                    : 'text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.a4SummaryViewTab}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className={`${THEME_CLASSES.secondaryButton} whitespace-nowrap cursor-pointer`}
            >
              {shareFeedback ? (
                <>
                  <Check className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                  <span>{shareFeedback}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                  <span>{t.shareBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className={`${THEME_CLASSES.secondaryButton} whitespace-nowrap cursor-pointer`}
            >
              {pdfFeedback ? (
                <>
                  <Check className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                  <span>{pdfFeedback}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                  <span>{t.downloadPdfBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className={`${THEME_CLASSES.primaryButton} whitespace-nowrap cursor-pointer`}
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>
                {mode === 'A4_SUMMARY' ? t.printA4Btn : t.printWristbandBtn}
              </span>
            </button>
          </div>
        </div>

        {printNotice && (
          <div className="px-3.5 py-2.5 rounded-[10px] bg-[#E6FAFD] dark:bg-[#0B2D38] border border-[#00B8D9]/40 text-xs font-medium text-[#00687B] dark:text-[#67E8F9] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{printNotice}</span>
          </div>
        )}
      </section>

      {/* Output Surface */}
      {mode === 'WRISTBAND' ? (
        <section
          aria-label="Patient Wristband Label Preview"
          className="print-sheet max-w-[780px] w-full mx-auto bg-white text-[#0B1B36] border-2 border-dashed border-[#8FA3C7] rounded-[16px] shadow-[0_4px_16px_rgba(22,104,220,0.08)] p-5 sm:p-6 flex flex-col gap-4"
        >
          {/* Wristband Top Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D6E4FF]">
            <div className="flex items-center gap-2">
              <img
                src="/assets/aistudio/1796328784098_d8aae61a.jpg"
                alt={t.brandTitle}
                className="w-7 h-7 rounded-[6px] object-cover border border-[#D6E4FF] bg-white shrink-0"
              />
              <span className="px-2.5 py-0.5 rounded-[6px] bg-[#1668DC] text-white text-[11px] font-bold tracking-wide">
                SANTÉ PLUS POLYCLINIC
              </span>
              <span className="text-xs font-semibold text-[#526484]">
                {t.wristbandSubtitle}
              </span>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                isDischarged
                  ? 'bg-[#E6FAFD] text-[#00687B]'
                  : admission.admissionStatus === 'ADMITTED'
                    ? 'bg-[#ECFDF3] text-[#15803D]'
                    : 'bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {translateAdmissionStatus(admission.admissionStatus)}
            </span>
          </div>

          {/* Core Wristband Label Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex flex-col gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-[#526484]">
                  {t.patientNameCaps}
                </span>
                <h1 className="font-display text-2xl font-bold text-[#0B1B36] leading-tight">
                  {patient.fullName}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
                <div>
                  <span className="text-xs text-[#526484] mr-1.5">{t.ageSexLabel}</span>
                  <strong className="font-semibold tabular-nums">
                    {patient.age} {t.yrs} · {patient.sex === 'FEMALE' ? t.femaleShort : t.maleShort}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[#526484] mr-1.5">{t.wardBedLabel}</span>
                  <strong className="font-semibold">
                    {ward ? `${ward.displayName} (${ward.registerCode})` : t.pending}
                    {bed ? ` · ${bed.bedLabel} (${bed.registerTag})` : ''}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#526484]">
                <span>{t.admittingShort} {specialistName}</span>
                <span>{t.wardMdShort} {genDoctorName}</span>
              </div>
            </div>

            {/* Text / MRN Identification Block */}
            <div className="sm:col-span-4 p-3.5 rounded-[12px] bg-[#F5F8FF] border border-[#D6E4FF] flex flex-col items-start sm:items-end justify-center gap-1">
              <span className="text-[10px] font-semibold tracking-wider text-[#526484]">
                {t.mrnCaps}
              </span>
              <span className="font-mono text-lg font-bold tracking-wider text-[#0B1B36] tabular-nums">
                {patient.mrn}
              </span>
              <span className="font-mono text-[11px] text-[#1668DC] tabular-nums">
                ID: {admission.admissionId}
              </span>
            </div>
          </div>

          {/* High-Visibility Allergy Band */}
          <div
            className={`px-3.5 py-2.5 rounded-[10px] border flex items-center gap-2 text-xs font-bold ${
              patient.allergies.length > 0
                ? 'bg-[#FFF1F0] border-[#FF4D4F] text-[#B91C1C]'
                : 'bg-[#ECFDF3] border-[#16A34A]/40 text-[#15803D]'
            }`}
          >
            {patient.allergies.length > 0 ? (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {t.allergiesCaps}{' '}
              {patient.allergies.length > 0
                ? patient.allergies.join(' · ').toUpperCase()
                : t.noneReportedCaps}
            </span>
          </div>
        </section>
      ) : (
        /* A4 Clinical Summary View */
        <article
          aria-label="A4 Clinical Summary View"
          className="print-sheet max-w-[820px] w-full mx-auto bg-white text-[#0B1B36] border border-[#D6E4FF] rounded-[16px] shadow-[0_4px_16px_rgba(22,104,220,0.08)] p-6 sm:p-10 flex flex-col gap-6"
        >
          {/* Document Letterhead */}
          <header className="pb-5 border-b-2 border-[#1668DC] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <img
                src="/assets/aistudio/1796328784098_d8aae61a.jpg"
                alt={t.brandTitle}
                className="w-12 h-12 rounded-[10px] object-cover border border-[#D6E4FF] bg-white shrink-0"
              />
              <div>
                <span className="text-xs font-bold tracking-wider text-[#1668DC]">
                  {t.a4BrandHeader}
                </span>
                <h1 className="font-display text-2xl font-bold text-[#0B1B36] mt-1">
                  {isDischarged ? t.a4DischargeTitle : t.a4AdmissionTitle}
                </h1>
                <p className="text-xs text-[#526484] mt-1">
                  {t.a4Subtitle}
                </p>
              </div>
            </div>

            <div className="sm:text-right flex flex-col gap-1">
              <span className="font-mono text-sm font-bold text-[#0B1B36] tabular-nums">
                {patient.mrn}
              </span>
              <span className="font-mono text-xs text-[#526484] tabular-nums">
                {admission.admissionId}
              </span>
              <span
                className={`inline-block sm:self-end px-2.5 py-0.5 rounded-full text-xs font-bold mt-1 ${
                  isDischarged
                    ? 'bg-[#E6FAFD] text-[#00687B]'
                    : admission.admissionStatus === 'ADMITTED'
                      ? 'bg-[#ECFDF3] text-[#15803D]'
                      : 'bg-[#FFFBEB] text-[#92400E]'
                }`}
              >
                {t.statusPrefix} {translateAdmissionStatus(admission.admissionStatus)}
              </span>
            </div>
          </header>

          {/* 2-Column Patient & Ward Placement Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="p-4 rounded-[12px] bg-[#F5F8FF] border border-[#D6E4FF] flex flex-col gap-2">
              <h2 className="font-display text-sm font-bold text-[#1668DC]">
                {t.patientDemographics}
              </h2>
              <div className="grid grid-cols-2 gap-y-2 text-xs sm:text-sm">
                <span className="text-[#526484]">{t.fullNameLabel}</span>
                <span className="font-semibold text-right">{patient.fullName}</span>

                <span className="text-[#526484]">{t.ageSexCol}</span>
                <span className="font-semibold text-right tabular-nums">
                  {patient.age} {t.yrs} · {patient.sex === 'FEMALE' ? t.female : t.male}
                </span>

                <span className="text-[#526484]">{t.dobLabel}</span>
                <span className="font-mono text-xs font-semibold text-right tabular-nums">
                  {patient.dob}
                </span>

                <span className="text-[#526484]">{t.weightCol}</span>
                <span className="font-mono text-xs font-semibold text-right tabular-nums">
                  {patient.weightKg.toFixed(1)} kg
                </span>

                <span className="text-[#526484]">{t.allergiesCol}</span>
                <span
                  className={`font-semibold text-right ${
                    patient.allergies.length > 0
                      ? 'text-[#B91C1C]'
                      : 'text-[#15803D]'
                  }`}
                >
                  {allergyText}
                </span>
              </div>
            </section>

            <section className="p-4 rounded-[12px] bg-[#F5F8FF] border border-[#D6E4FF] flex flex-col gap-2">
              <h2 className="font-display text-sm font-bold text-[#1668DC]">
                {t.wardPlacementCareTeam}
              </h2>
              <div className="grid grid-cols-2 gap-y-2 text-xs sm:text-sm">
                <span className="text-[#526484]">{t.assignedWardCol}</span>
                <span className="font-semibold text-right">
                  {ward ? `${ward.displayName} (${ward.registerCode})` : t.pendingWard}
                </span>

                <span className="text-[#526484]">{t.assignedBedCol}</span>
                <span className="font-mono text-xs font-bold text-right tabular-nums">
                  {bed
                    ? `${bed.roomLabel} · ${bed.bedLabel} (${bed.registerTag} · ${translateBedStatus(bed.status)})`
                    : t.unassigned}
                </span>

                <span className="text-[#526484]">{t.admittingSpecialist}</span>
                <span className="font-semibold text-right">
                  {specialistName}
                </span>

                <span className="text-[#526484]">{t.wardGeneralDoctor}</span>
                <span className="font-semibold text-right">
                  {genDoctorName}
                </span>

                <span className="text-[#526484]">
                  {isDischarged ? t.dischargedAtCol : t.admittedAtCol}
                </span>
                <span className="font-mono text-xs text-right tabular-nums">
                  {formatLocalizedTimestamp(
                    isDischarged ? admission.dischargedAt : admission.admittedAt,
                    language,
                    t.pending
                  )}
                </span>
              </div>
            </section>
          </div>

          {/* Pediatric Guardian Verification Block (for minors < 18) */}
          {isMinor && (
            <section
              className={`p-3.5 rounded-[12px] border flex flex-wrap items-center justify-between gap-3 text-xs ${
                guardianComplete
                  ? 'bg-[#ECFDF3] border-[#16A34A]/40 text-[#15803D]'
                  : 'bg-[#FFF1F0] border-[#FF4D4F]/60 text-[#B91C1C]'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <div>
                  <span className="font-display font-bold block">
                    {t.guardianSummaryTitle}
                  </span>
                  <span>
                    {t.guardianName}: {admission.guardianName?.trim() || t.unassigned}
                  </span>
                </div>
              </div>
              <span className="font-semibold">
                {guardianComplete
                  ? t.guardianVerifiedSummary
                  : t.guardianPendingSummary}
              </span>
            </section>
          )}

          {/* Clinical Vitals & Medication Snapshot (if recorded) */}
          {chart && (
            <section className="p-4 rounded-[12px] border border-[#D6E4FF] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#0B1B36]">
                  {t.latestVitalsMedSummary}
                </h2>
                <span className="font-mono text-xs text-[#526484] tabular-nums">
                  {t.recordedPrefix} {chart.vitals.recordedAt}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-[8px] bg-[#F5F8FF] border border-[#D6E4FF]">
                  <span className="block text-[#526484]">{t.bloodPressure}</span>
                  <strong className="font-mono text-sm tabular-nums">
                    {chart.vitals.bp} mmHg
                  </strong>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F5F8FF] border border-[#D6E4FF]">
                  <span className="block text-[#526484]">{t.temperature}</span>
                  <strong className="font-mono text-sm tabular-nums">
                    {chart.vitals.tempC} °C
                  </strong>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F5F8FF] border border-[#D6E4FF]">
                  <span className="block text-[#526484]">{t.pulseTitle}</span>
                  <strong className="font-mono text-sm tabular-nums">
                    {chart.vitals.pulse} bpm
                  </strong>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F5F8FF] border border-[#D6E4FF]">
                  <span className="block text-[#526484]">{t.spo2Title}</span>
                  <strong className="font-mono text-sm tabular-nums">
                    {chart.vitals.spo2}%
                  </strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D6E4FF] text-[#526484]">
                      <th className="py-2 pr-3 font-semibold">{t.medicationCol}</th>
                      <th className="py-2 pr-3 font-semibold">{t.doseRouteCol}</th>
                      <th className="py-2 pr-3 font-semibold">{t.scheduleCol}</th>
                      <th className="py-2 font-semibold text-right">{t.statusCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D6E4FF]/60">
                    {chart.medications.map((med) => {
                      const signedName = med.signedByStaffId
                        ? staff.find((s) => s.staffId === med.signedByStaffId)
                            ?.fullName ?? med.signedByStaffId
                        : t.unassigned;
                      return (
                        <tr key={med.medId}>
                          <td className="py-2 pr-3 font-semibold text-[#0B1B36]">
                            {med.name}
                          </td>
                          <td className="py-2 pr-3 text-[#526484] tabular-nums">
                            {med.dose} · {med.route}
                          </td>
                          <td className="py-2 pr-3 font-mono tabular-nums">
                            {med.scheduledTime}
                          </td>
                          <td className="py-2 text-right font-semibold">
                            {med.status === 'GIVEN'
                              ? `${t.givenWord} ${med.givenAt ?? ''} (${signedName})`
                              : t.scheduledDue}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Billing Clearance Status Footer */}
          {billing && (
            <section className="p-3.5 rounded-[12px] bg-[#F5F8FF] border border-[#D6E4FF] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#526484]">
                {t.billingClearanceStatus}
              </span>
              <span className="font-mono font-bold tabular-nums">
                {billing.balanceDueXaf === 0 || billing.insuranceCleared
                  ? t.clearedZeroBalance
                  : `${t.balanceDueCaps} · ${billing.balanceDueXaf.toLocaleString()} ${t.fcfa}`}
              </span>
            </section>
          )}

          {/* Verification / Sign-off Footer */}
          <footer className="pt-4 border-t border-[#D6E4FF] grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#526484]">
            <div>
              <span className="block font-semibold text-[#0B1B36]">
                {t.attendingPhysicianSignOff}
              </span>
              <span className="block mt-3 border-b border-[#D6E4FF] pb-1">
                {specialistName} / {genDoctorName}
              </span>
            </div>
            <div>
              <span className="block font-semibold text-[#0B1B36]">
                {t.wardNursingVerification}
              </span>
              <span className="block mt-3 border-b border-[#D6E4FF] pb-1">
                {assignedNurseName}
              </span>
            </div>
          </footer>
        </article>
      )}

      {/* Firestore Print & Export Audit Log */}
      <section
        aria-label={t.printAuditLogsTitle}
        className={`${THEME_CLASSES.card} no-print p-4 sm:p-5 flex flex-col gap-3`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#0B1B36] dark:text-white inline-flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
            <span>{t.printAuditLogsTitle}</span>
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#93C5FD] text-xs font-bold tabular-nums">
            {printLogs.length}
          </span>
        </div>

        {printLogs.length === 0 ? (
          <p className="text-xs text-[#526484] dark:text-[#9AB0D4]">
            {t.noPrintLogsYet}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {printLogs.slice(0, 12).map((log) => {
              const staffName =
                staff.find((s) => s.staffId === log.printedByStaffId)?.fullName ??
                log.printedByStaffId;
              return (
                <div
                  key={log.docId}
                  className="p-2.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[11px] shrink-0 ${
                        log.type === 'WRISTBAND'
                          ? 'bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9]'
                          : 'bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#93C5FD]'
                      }`}
                    >
                      {log.type === 'WRISTBAND'
                        ? t.wristbandViewTab
                        : t.a4SummaryViewTab}
                    </span>
                    <span className="font-mono font-bold text-[#0B1B36] dark:text-white tabular-nums">
                      {log.mrn}
                    </span>
                    <span className="text-[#526484] dark:text-[#9AB0D4] truncate">
                      · {staffName}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#526484] dark:text-[#9AB0D4] tabular-nums">
                    {formatLocalizedTimestamp(log.printedAt, language, t.pending)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
