import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  BedDouble,
  CheckCircle2,
  Clock,
  Lock,
  Settings,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useLanguage } from '../context/LanguageContext';
import { getBedStatusStyles, THEME_CLASSES } from '../theme';
import {
  type Admission,
  type BedStatus,
  type DemographicRule,
  evaluateWardEligibility,
  type Patient,
} from '../types/track3';
import { AdmissionGatePanel } from './AdmissionGatePanel';

export interface DemographicWardRouterProps {
  patient: Patient;
  admission: Admission;
  docVerifications: Record<string, boolean>;
  onSelectBed: (bedId: string | null) => void;
  onToggleDocument: (templateId: string) => void;
  onUpdateCareTeam: (patch: {
    admittingSpecialistId?: string;
    wardGenDoctorId?: string;
    assignedNurseId?: string;
  }) => void;
  onUpdateGuardian: (patch: {
    guardianName?: string;
    guardianIdVerified?: boolean;
    guardianSignatureCaptured?: boolean;
  }) => void;
  onFinalizeAdmission: () => void;
  onNavigateToAdmin: () => void;
}

function getRuleIcon(rule: DemographicRule) {
  switch (rule) {
    case 'PEDIATRIC':
      return Baby;
    case 'MATERNITY':
      return HeartWardIcon;
    default:
      return User;
  }
}

function HeartWardIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function getBedStatusIcon(status: BedStatus) {
  switch (status) {
    case 'AVAILABLE':
      return CheckCircle2;
    case 'OCCUPIED':
      return BedDouble;
    case 'CLEANING':
      return Clock;
    case 'MAINTENANCE':
      return Wrench;
  }
}

export const DemographicWardRouter: React.FC<DemographicWardRouterProps> = ({
  patient,
  admission,
  docVerifications,
  onSelectBed,
  onToggleDocument,
  onUpdateCareTeam,
  onUpdateGuardian,
  onFinalizeAdmission,
  onNavigateToAdmin,
}) => {
  const { wards, beds, updateBedStatus } = useClinicConfig();
  const { t, translateBedStatus, translateLockReason } = useLanguage();

  const activeWards = useMemo(() => wards.filter((w) => w.isActive), [wards]);

  const eligibilityByWardId = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateWardEligibility>> = {};
    for (const ward of activeWards) {
      map[ward.wardId] = evaluateWardEligibility(ward, patient);
    }
    return map;
  }, [activeWards, patient]);

  const eligibleWards = useMemo(
    () => activeWards.filter((w) => eligibilityByWardId[w.wardId]?.eligible),
    [activeWards, eligibilityByWardId]
  );

  const [activeWardId, setActiveWardId] = useState<string>(
    eligibleWards[0]?.wardId ?? activeWards[0]?.wardId ?? ''
  );
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const gateRef = useRef<HTMLElement | null>(null);
  const isAdmitted = admission.admissionStatus !== 'PENDING_DOCS';
  const selectedBedId = admission.bedId;

  useEffect(() => {
    if (selectedBedId) {
      const assignedBed = beds.find((b) => b.bedId === selectedBedId);
      if (
        assignedBed &&
        (isAdmitted || eligibilityByWardId[assignedBed.wardId]?.eligible)
      ) {
        setActiveWardId(assignedBed.wardId);
        return;
      }
    }
    setActiveWardId(eligibleWards[0]?.wardId ?? activeWards[0]?.wardId ?? '');
  }, [admission.admissionId, isAdmitted, selectedBedId]);

  useEffect(() => {
    if (!isAdmitted && !eligibilityByWardId[activeWardId]?.eligible) {
      setActiveWardId(eligibleWards[0]?.wardId ?? activeWards[0]?.wardId ?? '');
    }
  }, [activeWardId, activeWards, eligibilityByWardId, eligibleWards, isAdmitted]);

  useEffect(() => {
    if (isAdmitted || !selectedBedId) return;
    const chosen = beds.find((b) => b.bedId === selectedBedId);
    if (
      !chosen ||
      !eligibilityByWardId[chosen.wardId]?.eligible ||
      chosen.status !== 'AVAILABLE'
    ) {
      onSelectBed(null);
    }
  }, [beds, eligibilityByWardId, isAdmitted, onSelectBed, selectedBedId]);

  const activeWard =
    activeWards.find((w) => w.wardId === activeWardId) ?? activeWards[0] ?? null;

  const bedsInActiveWard = useMemo(() => {
    if (!activeWard) return [];
    const wardBeds = beds.filter((b) => b.wardId === activeWard.wardId);
    return onlyAvailable
      ? wardBeds.filter((b) => b.status === 'AVAILABLE')
      : wardBeds;
  }, [activeWard, beds, onlyAvailable]);

  const wardAvailability = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ward of activeWards) {
      map[ward.wardId] = 0;
    }
    for (const bed of beds) {
      if (bed.status === 'AVAILABLE' && map[bed.wardId] !== undefined) {
        map[bed.wardId] += 1;
      }
    }
    return map;
  }, [activeWards, beds]);

  const selectedBed = useMemo(
    () => beds.find((b) => b.bedId === selectedBedId) ?? null,
    [beds, selectedBedId]
  );

  const selectedBedWard = useMemo(
    () =>
      selectedBed
        ? wards.find((w) => w.wardId === selectedBed.wardId) ?? null
        : null,
    [selectedBed, wards]
  );

  if (activeWards.length === 0 || beds.length === 0) {
    return (
      <section
        aria-label="Empty Facility Configuration"
        className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-3`}
      >
        <Settings className="w-8 h-8 text-[#1668DC]" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white">
          {t.emptyConfigTitle}
        </h2>
        <p className="text-sm text-[#526484] dark:text-[#9AB0D4] max-w-md">
          {t.emptyConfigBody}
        </p>
        <button
          type="button"
          onClick={onNavigateToAdmin}
          className={`${THEME_CLASSES.primaryButton} mt-1 cursor-pointer`}
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
          <span>{t.goToAdminSetup}</span>
        </button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-20 lg:pb-6">
      {/* Minimal Patient Header */}
      <section
        aria-label="Patient Details"
        className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-full bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#60A5FA] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <User className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white truncate">
                {patient.fullName}
              </h1>
              <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD] tabular-nums">
                {patient.mrn}
              </span>
            </div>
            <p className="text-sm text-[#526484] dark:text-[#9AB0D4] tabular-nums mt-0.5">
              {patient.age} {t.yrs} · {patient.sex === 'FEMALE' ? t.female : t.male}
            </p>
          </div>
        </div>

        <span className="text-xs sm:text-sm font-medium text-[#00687B] dark:text-[#67E8F9] bg-[#E6FAFD] dark:bg-[#0B2D38] px-3 py-1.5 rounded-full whitespace-nowrap">
          {eligibleWards.length > 0
            ? eligibleWards.map((w) => w.displayName).join(' · ')
            : t.noEligibleWard}
        </span>
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Dynamic Wards & Bed Grid */}
        <section
          aria-label="Ward and Bed Selection"
          className={`${THEME_CLASSES.card} lg:col-span-7 p-4 sm:p-5 flex flex-col gap-5`}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                {t.selectWard}
              </h2>
              <button
                type="button"
                onClick={() => setOnlyAvailable((prev) => !prev)}
                className={`min-h-[36px] px-3 py-1 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  onlyAvailable
                    ? 'bg-[#1668DC] text-white border-[#1668DC]'
                    : 'bg-[#F5F8FF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4] border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC]'
                }`}
              >
                {onlyAvailable ? t.showingAvailable : t.availableOnly}
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Configured Wards"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {activeWards.map((ward) => {
                const eligibility = eligibilityByWardId[ward.wardId];
                const isSelected = activeWard?.wardId === ward.wardId;
                const freeCount = wardAvailability[ward.wardId] ?? 0;
                const WardIcon = getRuleIcon(ward.demographicRule);

                if (!eligibility?.eligible) {
                  return (
                    <div
                      key={ward.wardId}
                      role="tab"
                      aria-selected="false"
                      aria-disabled="true"
                      className="min-h-[76px] p-3 rounded-[12px] bg-[#F5F8FF] dark:bg-[#17274A]/60 border border-[#D6E4FF] dark:border-[#223866] flex flex-col justify-between gap-1.5 opacity-75 cursor-not-allowed select-none"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-display text-sm font-semibold text-[#526484] dark:text-[#9AB0D4] truncate">
                          {ward.displayName}
                        </span>
                        <Lock
                          className="w-3.5 h-3.5 text-[#FF4D4F] shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#B91C1C] dark:text-[#FCA5A5] truncate">
                          {translateLockReason(ward, patient) ?? eligibility?.lockReason}
                        </span>
                        <span className="font-mono text-[#526484] dark:text-[#9AB0D4] shrink-0">
                          {ward.registerCode}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={ward.wardId}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveWardId(ward.wardId)}
                    className={`min-h-[76px] p-3 rounded-[12px] text-left transition-colors duration-150 flex flex-col justify-between gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                      isSelected
                        ? 'bg-[#1668DC] text-white border border-[#1668DC]'
                        : 'bg-white dark:bg-[#17274A] text-[#0B1B36] dark:text-white border border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span className="font-display text-sm font-bold truncate">
                        {ward.displayName}
                      </span>
                      <WardIcon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected
                            ? 'text-white'
                            : 'text-[#1668DC] dark:text-[#60A5FA]'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 w-full text-xs">
                      <span
                        className={`font-semibold tabular-nums ${
                          isSelected
                            ? 'text-[#EBF3FF]'
                            : 'text-[#15803D] dark:text-[#6EE7B7]'
                        }`}
                      >
                        {freeCount} {t.availableCountSuffix}
                      </span>
                      <span
                        className={`font-mono ${
                          isSelected
                            ? 'text-white/80'
                            : 'text-[#526484] dark:text-[#9AB0D4]'
                        }`}
                      >
                        {ward.registerCode}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Bed Grid */}
          {activeWard && (
            <div className="pt-4 border-t border-[#D6E4FF] dark:border-[#223866] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                  {activeWard.displayName}
                </h2>
                <span className="font-mono text-xs text-[#526484] dark:text-[#9AB0D4] tabular-nums">
                  {activeWard.dailyBedRateXaf.toLocaleString()} {t.perDay}
                </span>
              </div>

              {bedsInActiveWard.length === 0 ? (
                <div className={`${THEME_CLASSES.subCard} p-6 text-center flex flex-col items-center gap-2`}>
                  <p className="text-sm font-medium text-[#526484] dark:text-[#9AB0D4]">
                    {t.noMatchingBedsPrefix} {activeWard.displayName}.
                  </p>
                  {onlyAvailable ? (
                    <button
                      type="button"
                      onClick={() => setOnlyAvailable(false)}
                      className={THEME_CLASSES.secondaryButton}
                    >
                      {t.showAllBeds}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onNavigateToAdmin}
                      className={THEME_CLASSES.secondaryButton}
                    >
                      {t.addBedsInAdmin}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bedsInActiveWard.map((bed) => {
                    const isAvailable = bed.status === 'AVAILABLE';
                    const isAssignedToPatient =
                      isAdmitted && selectedBedId === bed.bedId;
                    const isSelected = !isAdmitted && selectedBedId === bed.bedId;
                    const styles = getBedStatusStyles(bed.status);
                    const StatusIcon = getBedStatusIcon(bed.status);

                    if (!isAvailable || isAdmitted) {
                      const canMarkClean = bed.status === 'CLEANING';
                      return (
                        <div
                          key={bed.bedId}
                          aria-disabled={!canMarkClean}
                          className={`min-h-[88px] p-3.5 rounded-[12px] border flex flex-col justify-between gap-2 ${
                            isAssignedToPatient
                              ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-2 border-[#16A34A]'
                              : `${styles.cardClass} ${canMarkClean ? '' : 'opacity-85 cursor-not-allowed'}`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                              {bed.bedLabel}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                                isAssignedToPatient
                                  ? 'bg-[#16A34A] text-white'
                                  : styles.pillClass
                              }`}
                            >
                              <StatusIcon
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              {isAssignedToPatient
                                ? t.bedAssigned
                                : translateBedStatus(bed.status)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#526484] dark:text-[#9AB0D4]">
                            <span className="truncate">{bed.roomLabel}</span>
                            {canMarkClean ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateBedStatus(bed.bedId, 'AVAILABLE')
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-white dark:bg-[#101C36] border border-[#F59E0B]/60 text-[11px] font-semibold text-[#92400E] dark:text-[#FCD34D] hover:border-[#16A34A] hover:text-[#15803D] transition-colors cursor-pointer shrink-0"
                              >
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                                {t.markCleanBtn}
                              </button>
                            ) : (
                              <span className="font-mono shrink-0">{bed.registerTag}</span>
                            )}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={bed.bedId}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectBed(isSelected ? null : bed.bedId)}
                        className={`min-h-[88px] p-3.5 rounded-[12px] text-left transition-all duration-150 flex flex-col justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                          isSelected
                            ? 'bg-[#EBF3FF] dark:bg-[#152C56] border-2 border-[#1668DC] ring-2 ring-[#1668DC]/25'
                            : `border ${styles.cardClass}`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                            {bed.bedLabel}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                              isSelected ? 'bg-[#1668DC] text-white' : styles.pillClass
                            }`}
                          >
                            <CheckCircle2
                              className="w-3 h-3 shrink-0"
                              aria-hidden="true"
                            />
                            {isSelected ? t.bedSelected : t.bedAvailable}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 w-full text-xs">
                          <span className="text-[#526484] dark:text-[#9AB0D4] truncate">
                            {bed.roomLabel}
                          </span>
                          <span className="font-mono font-semibold text-[#15803D] dark:text-[#6EE7B7] tabular-nums whitespace-nowrap">
                            {bed.registerTag}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Dynamic Admission Gate */}
        <aside
          ref={gateRef}
          aria-label="Admission Gate and Checklist"
          className={`${THEME_CLASSES.card} lg:col-span-5 lg:sticky lg:top-6 p-4 sm:p-5`}
        >
          <AdmissionGatePanel
            patient={patient}
            admission={admission}
            docVerifications={docVerifications}
            selectedBed={selectedBed}
            selectedBedWard={selectedBedWard}
            onClearBed={() => onSelectBed(null)}
            onToggleDocument={onToggleDocument}
            onUpdateCareTeam={onUpdateCareTeam}
            onUpdateGuardian={onUpdateGuardian}
            onFinalizeAdmission={onFinalizeAdmission}
          />
        </aside>
      </div>

      {/* Compact Mobile Thumb-Zone Bar (<1024px) */}
      {selectedBed && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 px-4 py-2.5 bg-white/95 dark:bg-[#101C36]/95 backdrop-blur-md border-t border-[#D6E4FF] dark:border-[#223866] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold text-[#15803D] dark:text-[#6EE7B7]">
              {isAdmitted ? t.assignedBed : t.selectedBed}
            </span>
            <span className="font-mono text-sm font-bold text-[#0B1B36] dark:text-white tabular-nums truncate block">
              {selectedBed.bedLabel} · {selectedBed.registerTag}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              gateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className={`${THEME_CLASSES.primaryButton} shrink-0 whitespace-nowrap`}
          >
            {isAdmitted ? t.detailsBtn : t.checklistBtn}
          </button>
        </div>
      )}
    </div>
  );
};
