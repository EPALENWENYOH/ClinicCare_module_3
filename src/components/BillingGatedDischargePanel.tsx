import React, { useEffect, useState } from 'react';
import {
  Ban,
  BedDouble,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Printer,
  Receipt,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { THEME_CLASSES } from '../theme';
import type {
  Admission,
  BedConfig,
  BillingClearance,
  Patient,
  WardConfig,
} from '../types/track3';

export interface DischargeCandidateEntry {
  patient: Patient;
  admission: Admission;
  bed: BedConfig;
  ward: WardConfig;
  billing: BillingClearance;
}

export interface BillingGatedDischargePanelProps {
  entries: DischargeCandidateEntry[];
  onToggleBillingClearance: (admissionId: string) => void;
  onRecordFullPayment: (admissionId: string) => void;
  onCompleteDischarge: (admissionId: string) => void;
  onMarkBedClean: (bedId: string) => void;
  onOpenPrintPreview?: (admissionId: string) => void;
}

export const BillingGatedDischargePanel: React.FC<
  BillingGatedDischargePanelProps
> = ({
  entries,
  onToggleBillingClearance,
  onRecordFullPayment,
  onCompleteDischarge,
  onMarkBedClean,
  onOpenPrintPreview,
}) => {
  const { t, translateAdmissionStatus, translateBedStatus } = useLanguage();
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>(
    entries[0]?.admission.admissionId ?? ''
  );

  useEffect(() => {
    if (
      entries.length > 0 &&
      !entries.some((e) => e.admission.admissionId === selectedAdmissionId)
    ) {
      setSelectedAdmissionId(entries[0].admission.admissionId);
    }
  }, [entries, selectedAdmissionId]);

  const activeEntry =
    entries.find((e) => e.admission.admissionId === selectedAdmissionId) ??
    entries[0];

  if (!activeEntry) {
    return (
      <section className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-2`}>
        <Receipt className="w-7 h-7 text-[#1668DC]" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
          {t.noActiveAdmissionsTitle}
        </h2>
        <p className="text-sm text-[#526484] dark:text-[#9AB0D4]">
          {t.noActiveAdmissionsBody}
        </p>
      </section>
    );
  }

  const { patient, admission, bed, ward, billing } = activeEntry;
  const isDischarged = admission.admissionStatus === 'DISCHARGED';
  const isBillingCleared =
    billing.balanceDueXaf === 0 || billing.insuranceCleared === true;
  const effectiveBalanceDue = billing.insuranceCleared
    ? 0
    : billing.balanceDueXaf;

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Inpatient Discharge Queue (4 cols) */}
        <section
          aria-label="Discharge Queue"
          className={`${THEME_CLASSES.card} lg:col-span-4 p-4 flex flex-col gap-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.inpatientDischarge}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#93C5FD] text-xs font-semibold tabular-nums">
              {entries.filter((e) => e.admission.admissionStatus === 'ADMITTED').length}{' '}
              {t.activeCountSuffix}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {entries.map((entry) => {
              const selected =
                entry.admission.admissionId === activeEntry.admission.admissionId;
              const discharged = entry.admission.admissionStatus === 'DISCHARGED';
              const cleared =
                entry.billing.balanceDueXaf === 0 ||
                entry.billing.insuranceCleared;

              return (
                <button
                  key={entry.admission.admissionId}
                  type="button"
                  onClick={() =>
                    setSelectedAdmissionId(entry.admission.admissionId)
                  }
                  className={`min-h-[82px] p-3.5 rounded-[12px] text-left transition-colors duration-150 flex flex-col gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                    selected
                      ? 'bg-[#EBF3FF] dark:bg-[#152C56] border-2 border-[#1668DC]'
                      : 'bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white truncate">
                      {entry.patient.fullName}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#1668DC] dark:text-[#93C5FD] tabular-nums shrink-0">
                      {entry.bed.bedLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 w-full text-xs">
                    <span className="text-[#526484] dark:text-[#9AB0D4] truncate">
                      {entry.ward.displayName}
                    </span>
                    {discharged ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D] text-[11px] font-semibold shrink-0">
                        {t.dischargedCleaningPill}
                      </span>
                    ) : cleared ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] text-[11px] font-semibold shrink-0">
                        {t.billingClearedPill}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF1F0] dark:bg-[#3B1215] text-[#B91C1C] dark:text-[#FCA5A5] text-[11px] font-semibold tabular-nums shrink-0">
                        {t.dueShortPrefix} {entry.billing.balanceDueXaf.toLocaleString()} F
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Billing Clearance Gate & Discharge Action (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Patient & Bed Status Banner */}
          <section
            aria-label="Patient Discharge Header"
            className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white">
                  {patient.fullName}
                </h1>
                <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD] tabular-nums">
                  {patient.mrn}
                </span>
              </div>
              <p className="text-sm text-[#526484] dark:text-[#9AB0D4] mt-0.5">
                {ward.displayName} ({ward.registerCode}) · {bed.roomLabel} ·{' '}
                <strong className="font-mono text-[#0B1B36] dark:text-white tabular-nums">
                  {bed.bedLabel}
                </strong>{' '}
                ({bed.registerTag} · {translateBedStatus(bed.status)})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                  isDischarged
                    ? 'bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9]'
                    : 'bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#93C5FD]'
                }`}
              >
                {translateAdmissionStatus(admission.admissionStatus)}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                  bed.status === 'CLEANING'
                    ? 'bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D]'
                    : 'bg-[#1668DC] text-white'
                }`}
              >
                {bed.status === 'CLEANING' ? (
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {t.bedStatusPrefix} {translateBedStatus(bed.status)}
              </span>
            </div>
          </section>

          {/* Billing Clearance Card */}
          <section
            aria-label="Billing Clearance Gate"
            className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                  {t.billingInsuranceClearance}
                </h2>
              </div>

              {!isDischarged && (
                <div className="flex flex-wrap items-center gap-2">
                  {billing.balanceDueXaf > 0 && !billing.insuranceCleared && (
                    <button
                      type="button"
                      onClick={() => onRecordFullPayment(admission.admissionId)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold bg-[#1668DC] hover:bg-[#1D74F5] text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.recordFullPayment}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBillingClearance(admission.admissionId)
                    }
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isBillingCleared
                        ? 'bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4] hover:border-[#1668DC]'
                        : 'bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1B36]'
                    }`}
                  >
                    {isBillingCleared
                      ? t.revertUnpaid
                      : t.simulateClearance}
                  </button>
                </div>
              )}
            </div>

            {/* Gate Status Alert */}
            {isDischarged ? (
              <div className="p-4 rounded-[12px] bg-[#ECFDF3] dark:bg-[#0D2E1D] border border-[#16A34A]/45 text-[#15803D] dark:text-[#6EE7B7] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold">
                    {t.dischargeCompletedTitle}
                  </p>
                  <p className="text-xs sm:text-sm mt-0.5">
                    {t.markedDischarged} <strong>{t.admDischarged}</strong> {t.andBed}{' '}
                    <strong className="font-mono">{bed.bedLabel}</strong> ({bed.registerTag}){' '}
                    {t.transitionedTo} <strong>{t.bedCleaning}</strong>.
                  </p>
                </div>
              </div>
            ) : !isBillingCleared ? (
              <div
                role="alert"
                className="p-4 rounded-[12px] bg-[#FFF1F0] dark:bg-[#3B1215]/80 border border-[#FF4D4F] text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-3"
              >
                <Ban className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold">
                    {t.dischargeBlockedTitle}
                  </p>
                  <p className="text-xs sm:text-sm mt-0.5">
                    {t.dischargeBlockedBodyBefore}{' '}
                    <strong className="font-mono tabular-nums">
                      {effectiveBalanceDue.toLocaleString()} {t.fcfa}
                    </strong>{' '}
                    {t.dischargeBlockedBodyAfter}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-[12px] bg-[#ECFDF3] dark:bg-[#0D2E1D] border border-[#16A34A]/45 text-[#15803D] dark:text-[#6EE7B7] flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold">
                    {t.billingClearedReadyTitle}
                  </p>
                  <p className="text-xs sm:text-sm mt-0.5">
                    {t.balanceClearedMsg} <strong>{t.admDischarged}</strong> {t.andMoveBed}{' '}
                    <strong className="font-mono">{bed.bedLabel}</strong> ({bed.registerTag}){' '}
                    {t.toWord} <strong>{t.bedCleaning}</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* Billing Breakdown */}
            <div className={`${THEME_CLASSES.subCard} p-4 flex flex-col gap-2.5 text-sm`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526484] dark:text-[#9AB0D4]">
                  {t.totalInpatientCharges}
                </span>
                <span className="font-mono font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                  {billing.totalAmountXaf.toLocaleString()} {t.fcfa}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526484] dark:text-[#9AB0D4]">
                  {t.insuranceCovered}
                </span>
                <span className="font-mono font-semibold text-[#15803D] dark:text-[#6EE7B7] tabular-nums">
                  -{billing.insuranceCoveredXaf.toLocaleString()} {t.fcfa}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526484] dark:text-[#9AB0D4]">
                  {t.insuranceCleared}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    billing.insuranceCleared
                      ? 'text-[#15803D] dark:text-[#6EE7B7]'
                      : 'text-[#92400E] dark:text-[#FCD34D]'
                  }`}
                >
                  {billing.insuranceCleared ? t.yes : t.no}
                </span>
              </div>

              <div className="pt-2.5 border-t border-[#D6E4FF] dark:border-[#223866] flex items-center justify-between gap-2">
                <span className="font-display font-bold text-[#0B1B36] dark:text-white">
                  {t.balanceDue}
                </span>
                <span
                  className={`font-mono text-lg font-bold tabular-nums ${
                    isBillingCleared
                      ? 'text-[#15803D] dark:text-[#6EE7B7]'
                      : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  }`}
                >
                  {effectiveBalanceDue.toLocaleString()} {t.fcfa}
                </span>
              </div>
            </div>

            {/* Complete Discharge or Open Print Summary + Bed Turnaround CTA */}
            {isDischarged ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                {bed.status === 'CLEANING' ? (
                  <button
                    type="button"
                    onClick={() => onMarkBedClean(bed.bedId)}
                    className={`${THEME_CLASSES.secondaryButton} flex-1 cursor-pointer`}
                  >
                    <Sparkles className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                    <span>{t.markBedCleanAvailable}</span>
                  </button>
                ) : (
                  <div className="flex-1 min-h-[44px] px-4 py-2 rounded-[12px] bg-[#ECFDF3] dark:bg-[#0D2E1D] border border-[#16A34A]/35 text-[#15803D] dark:text-[#6EE7B7] text-xs font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.bedMarkedAvailableMsg}</span>
                  </div>
                )}

                {onOpenPrintPreview && (
                  <button
                    type="button"
                    onClick={() => onOpenPrintPreview(admission.admissionId)}
                    className={`${THEME_CLASSES.primaryButton} flex-1 cursor-pointer`}
                  >
                    <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.openDischargePreview}</span>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={!isBillingCleared}
                onClick={() => onCompleteDischarge(admission.admissionId)}
                className={`min-h-[48px] w-full px-4 py-3 rounded-[12px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                  isBillingCleared
                    ? 'bg-[#16A34A] hover:bg-[#15803D] text-white cursor-pointer'
                    : 'bg-[#E1EAFF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4] cursor-not-allowed'
                }`}
              >
                {isBillingCleared ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{t.completeDischarge}</span>
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
