import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Pill,
  Plus,
  Scale,
  ShieldAlert,
  Stethoscope,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useLanguage } from '../context/LanguageContext';
import { THEME_CLASSES } from '../theme';
import type {
  Admission,
  BedConfig,
  Patient,
  WardConfig,
  WardMarChart,
  WardMarMedication,
} from '../types/track3';

export interface AdmittedPatientEntry {
  patient: Patient;
  admission: Admission;
  bed: BedConfig;
  ward: WardConfig;
  chart: WardMarChart;
}

export interface WardMarVitalsBoardProps {
  admittedEntries: AdmittedPatientEntry[];
  activeNurseId: string;
  onSelectNurse: (staffId: string) => void;
  onSaveVitals: (
    admissionId: string,
    vitals: WardMarChart['vitals']
  ) => void;
  onAdministerMedication: (
    admissionId: string,
    medId: string,
    nurseStaffId: string
  ) => void;
  onAddMedication: (
    admissionId: string,
    medication: Omit<WardMarMedication, 'medId' | 'status'>
  ) => void;
}

export const WardMarVitalsBoard: React.FC<WardMarVitalsBoardProps> = ({
  admittedEntries,
  activeNurseId,
  onSelectNurse,
  onSaveVitals,
  onAdministerMedication,
  onAddMedication,
}) => {
  const { wards, staff, toggleFloatPool } = useClinicConfig();
  const { t, translateAdmissionStatus } = useLanguage();

  const activeNurses = staff.filter(
    (s) => s.isActive && s.role === 'WARD_NURSE'
  );
  const activeNurse =
    activeNurses.find((n) => n.staffId === activeNurseId) ??
    activeNurses[0] ??
    null;

  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>(
    admittedEntries[0]?.admission.admissionId ?? ''
  );
  const [breakGlassReasons, setBreakGlassReasons] = useState<
    Record<string, string>
  >({});
  const [overrideInput, setOverrideInput] = useState('');

  useEffect(() => {
    if (
      admittedEntries.length > 0 &&
      !admittedEntries.some(
        (e) => e.admission.admissionId === selectedAdmissionId
      )
    ) {
      setSelectedAdmissionId(admittedEntries[0].admission.admissionId);
    }
  }, [admittedEntries, selectedAdmissionId]);

  const activeEntry =
    admittedEntries.find(
      (e) => e.admission.admissionId === selectedAdmissionId
    ) ?? admittedEntries[0];

  const [bp, setBp] = useState('');
  const [tempC, setTempC] = useState('');
  const [pulse, setPulse] = useState('');
  const [spo2, setSpo2] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [vitalsSavedFlag, setVitalsSavedFlag] = useState(false);
  const [vitalsError, setVitalsError] = useState<string | null>(null);

  const [showAddMed, setShowAddMed] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDose, setNewMedDose] = useState('');
  const [newMedRoute, setNewMedRoute] = useState('PO');
  const [newMedTime, setNewMedTime] = useState('18:00');

  useEffect(() => {
    if (!activeEntry) return;
    setBp(activeEntry.chart.vitals.bp);
    setTempC(String(activeEntry.chart.vitals.tempC));
    setPulse(String(activeEntry.chart.vitals.pulse));
    setSpo2(String(activeEntry.chart.vitals.spo2));
    setWeightKg(String(activeEntry.chart.vitals.weightKg));
    setVitalsSavedFlag(false);
    setVitalsError(null);
    setOverrideInput('');
    setShowAddMed(false);
  }, [activeEntry?.admission.admissionId]);

  if (!activeEntry) {
    return (
      <section className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-2`}>
        <Activity className="w-7 h-7 text-[#1668DC]" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
          {t.noAdmittedTitle}
        </h2>
        <p className="text-sm text-[#526484] dark:text-[#9AB0D4]">
          {t.noAdmittedBody}
        </p>
      </section>
    );
  }

  if (!activeNurse) {
    return (
      <section className={`${THEME_CLASSES.card} p-8 text-center flex flex-col items-center gap-2`}>
        <UserCheck className="w-7 h-7 text-[#1668DC]" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
          {t.noActiveWardNursesTitle}
        </h2>
        <p className="text-sm text-[#526484] dark:text-[#9AB0D4]">
          {t.noActiveWardNursesBody}
        </p>
      </section>
    );
  }

  const { patient, admission, bed, ward, chart } = activeEntry;
  const nurseWard = wards.find((w) => w.wardId === activeNurse.assignedWardId);
  const wardMatches = activeNurse.assignedWardId === ward.wardId;
  const overrideKey = `${admission.admissionId}:${activeNurse.staffId}`;
  const hasOverride = Boolean(breakGlassReasons[overrideKey]);
  const canEditChart = wardMatches || activeNurse.isFloatNurse || hasOverride;
  const isPediatric = patient.age < 18;
  const numericWeight = Number.parseFloat(weightKg);
  const displayWeight =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? numericWeight
      : chart.vitals.weightKg;

  const specialistName =
    staff.find((s) => s.staffId === admission.admittingSpecialistId)?.fullName ??
    t.unassigned;
  const genDoctorName =
    staff.find((s) => s.staffId === admission.wardGenDoctorId)?.fullName ??
    t.unassigned;

  const handleVitalsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditChart) return;

    const cleanBp = bp.trim();
    const parsedTemp = Number.parseFloat(tempC);
    const parsedPulse = Number.parseInt(pulse, 10);
    const parsedSpo2 = Number.parseInt(spo2, 10);
    const parsedWeight = Number.parseFloat(weightKg);

    if (
      !cleanBp ||
      !Number.isFinite(parsedTemp) ||
      parsedTemp < 30 ||
      parsedTemp > 45 ||
      !Number.isFinite(parsedPulse) ||
      parsedPulse < 20 ||
      parsedPulse > 250 ||
      !Number.isFinite(parsedSpo2) ||
      parsedSpo2 < 50 ||
      parsedSpo2 > 100 ||
      !Number.isFinite(parsedWeight) ||
      parsedWeight <= 0
    ) {
      setVitalsError(t.vitalsValidationError);
      setVitalsSavedFlag(false);
      return;
    }

    setVitalsError(null);
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    onSaveVitals(admission.admissionId, {
      bp: cleanBp,
      tempC: parsedTemp,
      pulse: parsedPulse,
      spo2: parsedSpo2,
      weightKg: parsedWeight,
      recordedAt: nowTime,
    });
    setVitalsSavedFlag(true);
  };

  const handleAddMedicationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditChart || !newMedName.trim() || !newMedDose.trim()) return;
    onAddMedication(admission.admissionId, {
      name: newMedName.trim(),
      dose: newMedDose.trim(),
      route: newMedRoute.trim() || 'PO',
      scheduledTime: newMedTime.trim() || '18:00',
    });
    setNewMedName('');
    setNewMedDose('');
    setNewMedRoute('PO');
    setNewMedTime('18:00');
    setShowAddMed(false);
  };

  const handleUnlockBreakGlass = (e: React.FormEvent) => {
    e.preventDefault();
    const reason = overrideInput.trim();
    if (!reason) return;
    setBreakGlassReasons((prev) => ({
      ...prev,
      [overrideKey]: reason,
    }));
    setOverrideInput('');
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Dynamic Nurse Shift & Ward Context Bar */}
      <section
        aria-label="Active Nurse Context"
        className={`${THEME_CLASSES.card} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.activeWardNurse}
            </span>
            <select
              aria-label={t.activeWardNurse}
              value={activeNurse.staffId}
              onChange={(e) => onSelectNurse(e.target.value)}
              className="mt-0.5 min-h-[38px] px-2.5 py-1 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1668DC]"
            >
              {activeNurses.map((n) => {
                const w = wards.find((item) => item.wardId === n.assignedWardId);
                return (
                  <option key={n.staffId} value={n.staffId}>
                    {n.fullName} ({n.employeeCode}) ·{' '}
                    {n.isFloatNurse ? t.floatPool : w?.displayName ?? t.unassigned}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
              activeNurse.isFloatNurse
                ? 'bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9]'
                : 'bg-[#EBF3FF] dark:bg-[#17274A] text-[#1668DC] dark:text-[#93C5FD]'
            }`}
          >
            {nurseWard ? nurseWard.displayName : t.noWardAssigned}
          </span>

          <button
            type="button"
            aria-pressed={activeNurse.isFloatNurse}
            onClick={() => toggleFloatPool(activeNurse.staffId)}
            className={`min-h-[40px] px-3 py-1.5 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              activeNurse.isFloatNurse
                ? 'bg-[#00B8D9] text-white border-[#00B8D9]'
                : 'bg-[#F5F8FF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4] border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC]'
            }`}
          >
            {activeNurse.isFloatNurse ? t.floatNurseOn : t.floatNurseOff}
          </button>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Admitted Patient Census (4 cols) */}
        <section
          aria-label="Admitted Ward Patients"
          className={`${THEME_CLASSES.card} lg:col-span-4 p-4 flex flex-col gap-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.admittedPatients}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] text-xs font-semibold tabular-nums">
              {admittedEntries.length} {t.activeCountSuffix}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {admittedEntries.map((entry) => {
              const selected =
                entry.admission.admissionId === activeEntry.admission.admissionId;
              const lockedForNurse =
                !activeNurse.isFloatNurse &&
                activeNurse.assignedWardId !== entry.ward.wardId &&
                !breakGlassReasons[`${entry.admission.admissionId}:${activeNurse.staffId}`];

              return (
                <button
                  key={entry.admission.admissionId}
                  type="button"
                  onClick={() => setSelectedAdmissionId(entry.admission.admissionId)}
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

                  <div className="flex items-center justify-between gap-2 w-full text-xs text-[#526484] dark:text-[#9AB0D4]">
                    <span className="truncate">
                      {entry.ward.displayName} · {entry.patient.age}{t.yrShort}{' '}
                      {entry.patient.sex === 'FEMALE' ? t.femaleShort : t.maleShort}
                    </span>
                    {lockedForNurse ? (
                      <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold shrink-0">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        {t.lockedLabel}
                      </span>
                    ) : (
                      <span className="text-[#15803D] dark:text-[#6EE7B7] font-semibold shrink-0">
                        {entry.chart.medications.filter((m) => m.status === 'DUE').length}{' '}
                        {t.dueCountSuffix}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active Patient Header + Ward Lock + Vitals + MAR (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          <section
            aria-label="Inpatient Care Team"
            className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white">
                    {patient.fullName}
                  </h1>
                  <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD] tabular-nums">
                    {patient.mrn}
                  </span>
                </div>
                <p className="text-sm text-[#526484] dark:text-[#9AB0D4] tabular-nums mt-0.5">
                  {patient.age} {t.yrs} · {patient.sex === 'FEMALE' ? t.female : t.male} ·{' '}
                  {ward.displayName} · {bed.roomLabel} ({bed.bedLabel} / {bed.registerTag})
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] text-xs font-semibold whitespace-nowrap">
                {translateAdmissionStatus(admission.admissionStatus)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`${THEME_CLASSES.subCard} p-3 flex items-center gap-3`}>
                <Stethoscope
                  className="w-4 h-4 text-[#1668DC] dark:text-[#60A5FA] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.admittingSpecialist}
                  </span>
                  <span className="text-sm font-semibold text-[#0B1B36] dark:text-white truncate block">
                    {specialistName}
                  </span>
                </div>
              </div>

              <div className={`${THEME_CLASSES.subCard} p-3 flex items-center gap-3`}>
                <Stethoscope
                  className="w-4 h-4 text-[#00687B] dark:text-[#67E8F9] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.wardGeneralDoctor}
                  </span>
                  <span className="text-sm font-semibold text-[#0B1B36] dark:text-white truncate block">
                    {genDoctorName}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Ward-Lock Warning Banner (403) */}
          {!canEditChart && (
            <section
              role="alert"
              aria-label="Ward Lock Warning"
              className="p-4 rounded-[16px] bg-[#FFF1F0] dark:bg-[#3B1215]/80 border border-[#FF4D4F] flex flex-col gap-3"
            >
              <div className="flex items-start gap-2.5 text-[#B91C1C] dark:text-[#FCA5A5]">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-sm font-bold">
                    {t.wardLockedTitle}
                  </h2>
                  <p className="text-xs sm:text-sm mt-0.5">
                    {activeNurse.fullName} {t.wardLockedAssignedTo}{' '}
                    <strong>{nurseWard?.displayName ?? t.unassigned}</strong>,{' '}
                    {patient.fullName} {t.wardLockedAdmittedIn}{' '}
                    <strong>{ward.displayName}</strong>.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleUnlockBreakGlass}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={overrideInput}
                  onChange={(e) => setOverrideInput(e.target.value)}
                  placeholder={t.breakGlassPlaceholder}
                  aria-label={t.breakGlassPlaceholder}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#FF4D4F]/60 text-sm text-[#0B1B36] dark:text-white placeholder:text-[#526484]/70 focus:outline-none focus:ring-2 focus:ring-[#FF4D4F]"
                />
                <button
                  type="submit"
                  disabled={!overrideInput.trim()}
                  className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#FF4D4F] hover:bg-[#D92D20] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.breakGlassUnlock}</span>
                </button>
              </form>
            </section>
          )}

          {hasOverride && !wardMatches && !activeNurse.isFloatNurse && (
            <div className="px-4 py-2.5 rounded-[12px] bg-[#FFFBEB] dark:bg-[#332409] border border-[#F59E0B] text-xs font-semibold text-[#92400E] dark:text-[#FCD34D]">
              {t.breakGlassActivePrefix} {breakGlassReasons[overrideKey]}
            </div>
          )}

          {/* Quick Vitals Logger */}
          <section
            aria-label="Vitals Logger"
            className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                  {t.vitalsLogger}
                </h2>
              </div>
              <span className="font-mono text-xs text-[#526484] dark:text-[#9AB0D4] tabular-nums">
                {t.lastRecorded} {chart.vitals.recordedAt}
                {chart.vitalsHistory && chart.vitalsHistory.length > 1
                  ? ` · ${t.vitalsHistoryCount} ${chart.vitalsHistory.length}`
                  : ''}
              </span>
            </div>

            <form onSubmit={handleVitalsSubmit} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.bpLabel}
                  </span>
                  <input
                    type="text"
                    disabled={!canEditChart}
                    value={bp}
                    onChange={(e) => {
                      setBp(e.target.value);
                      setVitalsSavedFlag(false);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.tempLabel}
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    disabled={!canEditChart}
                    value={tempC}
                    onChange={(e) => {
                      setTempC(e.target.value);
                      setVitalsSavedFlag(false);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.pulseLabel}
                  </span>
                  <input
                    type="number"
                    disabled={!canEditChart}
                    value={pulse}
                    onChange={(e) => {
                      setPulse(e.target.value);
                      setVitalsSavedFlag(false);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.spo2Label}
                  </span>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    disabled={!canEditChart}
                    value={spo2}
                    onChange={(e) => {
                      setSpo2(e.target.value);
                      setVitalsSavedFlag(false);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
                  <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.weightLabel}
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    disabled={!canEditChart}
                    value={weightKg}
                    onChange={(e) => {
                      setWeightKg(e.target.value);
                      setVitalsSavedFlag(false);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums disabled:opacity-60"
                  />
                </label>
              </div>

              {vitalsError && (
                <div className="px-3 py-2 rounded-[10px] bg-[#FFF1F0] dark:bg-[#3B1215]/70 border border-[#FF4D4F] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{vitalsError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {vitalsSavedFlag ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#6EE7B7]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {t.vitalsSavedAt} {chart.vitals.recordedAt}
                  </span>
                ) : (
                  <span className="text-xs text-[#526484] dark:text-[#9AB0D4]">
                    {t.vitalsUpdateHint}
                  </span>
                )}

                <button
                  type="submit"
                  disabled={!canEditChart}
                  className={`${
                    canEditChart
                      ? THEME_CLASSES.primaryButton
                      : 'min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#E1EAFF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4] font-semibold text-sm cursor-not-allowed'
                  } whitespace-nowrap`}
                >
                  {t.saveVitals}
                </button>
              </div>
            </form>
          </section>

          {/* Medication Administration Record (MAR) */}
          <section
            aria-label="Medication Administration Record"
            className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#1668DC]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
                  {t.marTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isPediatric && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6FAFD] dark:bg-[#0B2D38] border border-[#00B8D9]/40 text-[#00687B] dark:text-[#67E8F9] text-xs font-semibold tabular-nums">
                    <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {t.pediatricWeightCheck} {displayWeight.toFixed(1)} kg ·{' '}
                    {t.maxParacetamol} {Math.round(displayWeight * 15)} {t.perDoseSuffix}
                  </span>
                )}

                {canEditChart && (
                  <button
                    type="button"
                    onClick={() => setShowAddMed((prev) => !prev)}
                    className="min-h-[36px] px-3 py-1 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC] text-xs font-semibold text-[#1668DC] dark:text-[#93C5FD] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.addMedBtn}</span>
                  </button>
                )}
              </div>
            </div>

            {showAddMed && canEditChart && (
              <form
                onSubmit={handleAddMedicationSubmit}
                className={`${THEME_CLASSES.subCard} p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end`}
              >
                <label className="flex flex-col gap-1 sm:col-span-4">
                  <span className="text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.medNameLabel}
                  </span>
                  <input
                    type="text"
                    required
                    value={newMedName}
                    onChange={(e) => setNewMedName(e.target.value)}
                    placeholder={t.medNamePlaceholder}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-[9px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-3">
                  <span className="text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.medDoseLabel}
                  </span>
                  <input
                    type="text"
                    required
                    value={newMedDose}
                    onChange={(e) => setNewMedDose(e.target.value)}
                    placeholder={t.medDosePlaceholder}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-[9px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.medRouteLabel}
                  </span>
                  <select
                    value={newMedRoute}
                    onChange={(e) => setNewMedRoute(e.target.value)}
                    className="min-h-[40px] px-2 py-1.5 rounded-[9px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
                  >
                    <option value="PO">PO</option>
                    <option value="IV">IV</option>
                    <option value="IM">IM</option>
                    <option value="SC">SC</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 sm:col-span-1">
                  <span className="text-[11px] font-semibold text-[#526484] dark:text-[#9AB0D4]">
                    {t.medTimeLabel}
                  </span>
                  <input
                    type="text"
                    value={newMedTime}
                    onChange={(e) => setNewMedTime(e.target.value)}
                    className="min-h-[40px] px-2 py-1.5 rounded-[9px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] font-mono text-xs font-semibold text-[#0B1B36] dark:text-white tabular-nums"
                  />
                </label>

                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[40px] px-3 py-1.5 rounded-[9px] bg-[#1668DC] hover:bg-[#1D74F5] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {t.addToMarBtn}
                </button>
              </form>
            )}

            <div className="flex flex-col gap-2.5">
              {chart.medications.map((med) => {
                const isGiven = med.status === 'GIVEN';
                const signedByName = med.signedByStaffId
                  ? staff.find((s) => s.staffId === med.signedByStaffId)?.fullName ??
                    med.signedByStaffId
                  : null;

                return (
                  <div
                    key={med.medId}
                    className={`p-3.5 rounded-[12px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isGiven
                        ? 'bg-[#ECFDF3]/55 dark:bg-[#0D2E1D]/55 border-[#16A34A]/35'
                        : 'bg-[#F5F8FF] dark:bg-[#17274A] border-[#D6E4FF] dark:border-[#223866]'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                          {med.name}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#1668DC] dark:text-[#93C5FD] tabular-nums">
                          {med.dose}
                        </span>
                      </div>
                      <span className="text-xs text-[#526484] dark:text-[#9AB0D4] tabular-nums">
                        {t.routeLabel} {med.route} · {t.scheduledLabel} {med.scheduledTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      {isGiven ? (
                        <div className="flex flex-col sm:items-end gap-0.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] border border-[#16A34A]/30 text-[11px] font-semibold whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            {t.administeredAt} · {med.givenAt}
                          </span>
                          <span className="text-[11px] text-[#526484] dark:text-[#9AB0D4]">
                            {t.signedPrefix} {signedByName}
                          </span>
                        </div>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D] border border-[#F59E0B]/40 text-[11px] font-semibold whitespace-nowrap">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {t.dueBadge}
                          </span>
                          <button
                            type="button"
                            disabled={!canEditChart}
                            onClick={() =>
                              onAdministerMedication(
                                admission.admissionId,
                                med.medId,
                                activeNurse.staffId
                              )
                            }
                            className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap ${
                              canEditChart
                                ? 'bg-[#1668DC] hover:bg-[#1D74F5] text-white cursor-pointer'
                                : 'bg-[#E1EAFF] dark:bg-[#101C36] text-[#526484] dark:text-[#9AB0D4] cursor-not-allowed'
                            }`}
                          >
                            {t.administerBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
