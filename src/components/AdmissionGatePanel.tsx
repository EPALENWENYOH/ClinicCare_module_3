import React from 'react';
import {
  BedDouble,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useLanguage } from '../context/LanguageContext';
import { THEME_CLASSES } from '../theme';
import type {
  Admission,
  BedConfig,
  Patient,
  WardConfig,
} from '../types/track3';

export interface AdmissionGatePanelProps {
  patient: Patient;
  admission: Admission;
  docVerifications: Record<string, boolean>;
  selectedBed: BedConfig | null;
  selectedBedWard: WardConfig | null;
  onClearBed: () => void;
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
}

export const AdmissionGatePanel: React.FC<AdmissionGatePanelProps> = ({
  patient,
  admission,
  docVerifications,
  selectedBed,
  selectedBedWard,
  onClearBed,
  onToggleDocument,
  onUpdateCareTeam,
  onUpdateGuardian,
  onFinalizeAdmission,
}) => {
  const { staff, checklistTemplates } = useClinicConfig();
  const { t, translateAdmissionStatus, translateBedStatus } = useLanguage();

  const isMinor = patient.age < 18;
  const isAdmitted = admission.admissionStatus !== 'PENDING_DOCS';

  const specialists = staff.filter(
    (s) => s.isActive && s.role === 'SPECIALIST'
  );
  const generalDoctors = staff.filter(
    (s) => s.isActive && s.role === 'GENERAL_DOCTOR'
  );
  const wardNurses = staff.filter(
    (s) => s.isActive && s.role === 'WARD_NURSE'
  );

  const selectedSpecialistId = specialists.some(
    (s) => s.staffId === admission.admittingSpecialistId
  )
    ? admission.admittingSpecialistId
    : '';
  const selectedGenDoctorId = generalDoctors.some(
    (s) => s.staffId === admission.wardGenDoctorId
  )
    ? admission.wardGenDoctorId
    : '';
  const selectedNurseId = wardNurses.some(
    (s) => s.staffId === admission.assignedNurseId
  )
    ? admission.assignedNurseId
    : '';

  const applicableTemplates = checklistTemplates.filter(
    (t) =>
      t.isActive &&
      (t.requiredForAll || (t.requiredForMinorsOnly && isMinor))
  );

  const verifiedCount = applicableTemplates.filter((t) =>
    Boolean(docVerifications[t.templateId])
  ).length;

  const allDocsVerified =
    applicableTemplates.length > 0 &&
    applicableTemplates.every((t) => Boolean(docVerifications[t.templateId]));

  const guardianComplete =
    !isMinor ||
    (Boolean(admission.guardianName?.trim()) &&
      admission.guardianIdVerified &&
      admission.guardianSignatureCaptured);

  const canFinalize =
    !isAdmitted && Boolean(selectedBed) && allDocsVerified && guardianComplete;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
          {t.admissionGate}
        </h2>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
            isAdmitted
              ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
              : 'bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D]'
          }`}
        >
          {translateAdmissionStatus(admission.admissionStatus)}
        </span>
      </div>

      {/* Selected / Assigned Bed Summary */}
      {!selectedBed || !selectedBedWard ? (
        <div className={`${THEME_CLASSES.subCard} p-4 text-center flex flex-col items-center gap-1.5`}>
          <BedDouble className="w-5 h-5 text-[#1668DC] dark:text-[#60A5FA]" aria-hidden="true" />
          <p className="text-xs font-medium text-[#526484] dark:text-[#9AB0D4]">
            {t.selectAvailableBedFirst}
          </p>
        </div>
      ) : (
        <div
          className={`p-3.5 rounded-[12px] border flex flex-col gap-1.5 ${
            isAdmitted
              ? 'bg-[#ECFDF3]/80 dark:bg-[#0D2E1D] border-[#16A34A]/45'
              : 'bg-[#EBF3FF] dark:bg-[#152C56] border-[#1668DC]/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                isAdmitted
                  ? 'text-[#15803D] dark:text-[#6EE7B7]'
                  : 'text-[#1668DC] dark:text-[#93C5FD]'
              }`}
            >
              {selectedBedWard.displayName} ({selectedBedWard.registerCode})
            </span>
            {!isAdmitted && (
              <button
                type="button"
                onClick={onClearBed}
                aria-label={t.changeBed}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#526484] dark:text-[#9AB0D4] hover:text-[#0B1B36] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                {t.changeBed}
              </button>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold text-[#0B1B36] dark:text-white tabular-nums">
              {selectedBed.bedLabel} · {selectedBed.registerTag}
            </span>
            <span className="font-mono text-xs font-semibold text-[#526484] dark:text-[#9AB0D4] tabular-nums">
              {selectedBedWard.dailyBedRateXaf.toLocaleString()} {t.perDay}
            </span>
          </div>
          <span className="text-xs text-[#526484] dark:text-[#9AB0D4]">
            {selectedBed.roomLabel} ·{' '}
            <strong className="font-semibold text-[#0B1B36] dark:text-white">
              {translateBedStatus(selectedBed.status)}
            </strong>
          </span>
        </div>
      )}

      {/* Dynamic Care Team Selectors (from Admin Staff Roster) */}
      <div className="grid grid-cols-1 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
            {t.admittingSpecialist}
          </span>
          <select
            disabled={isAdmitted}
            value={selectedSpecialistId}
            onChange={(e) =>
              onUpdateCareTeam({ admittingSpecialistId: e.target.value })
            }
            className="min-h-[40px] px-2.5 py-1.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white disabled:opacity-75"
          >
            {specialists.length === 0 ? (
              <option value="">{t.noActiveSpecialists}</option>
            ) : (
              selectedSpecialistId === '' && (
                <option value="">{t.selectStaffOption}</option>
              )
            )}
            {specialists.map((doc) => (
              <option key={doc.staffId} value={doc.staffId}>
                {doc.fullName} ({doc.employeeCode})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.wardGeneralDoctor}
            </span>
            <select
              disabled={isAdmitted}
              value={selectedGenDoctorId}
              onChange={(e) =>
                onUpdateCareTeam({ wardGenDoctorId: e.target.value })
              }
              className="min-h-[40px] px-2.5 py-1.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white disabled:opacity-75"
            >
              {generalDoctors.length === 0 ? (
                <option value="">{t.noActiveGps}</option>
              ) : (
                selectedGenDoctorId === '' && (
                  <option value="">{t.selectStaffOption}</option>
                )
              )}
              {generalDoctors.map((doc) => (
                <option key={doc.staffId} value={doc.staffId}>
                  {doc.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
              {t.assignedNurse}
            </span>
            <select
              disabled={isAdmitted}
              value={selectedNurseId}
              onChange={(e) =>
                onUpdateCareTeam({ assignedNurseId: e.target.value })
              }
              className="min-h-[40px] px-2.5 py-1.5 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white disabled:opacity-75"
            >
              {wardNurses.length === 0 ? (
                <option value="">{t.noActiveNurses}</option>
              ) : (
                selectedNurseId === '' && (
                  <option value="">{t.selectStaffOption}</option>
                )
              )}
              {wardNurses.map((nurse) => (
                <option key={nurse.staffId} value={nurse.staffId}>
                  {nurse.fullName}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Dynamic Checklist from Admin Register Templates */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
            {t.admissionChecklistTitle}
          </span>
          <span className="font-mono text-xs text-[#526484] dark:text-[#9AB0D4] tabular-nums">
            {verifiedCount}/{applicableTemplates.length}
          </span>
        </div>

        {applicableTemplates.length === 0 ? (
          <div className={`${THEME_CLASSES.subCard} p-3 text-xs text-[#526484] dark:text-[#9AB0D4]`}>
            {t.noChecklistConfigured}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {applicableTemplates.map((tpl) => {
              const verified = Boolean(docVerifications[tpl.templateId]);
              return (
                <button
                  key={tpl.templateId}
                  type="button"
                  disabled={isAdmitted}
                  onClick={() => onToggleDocument(tpl.templateId)}
                  aria-pressed={verified}
                  className={`min-h-[48px] px-3 py-2 rounded-[12px] border text-left flex items-center justify-between gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
                    isAdmitted ? 'cursor-default opacity-90' : 'cursor-pointer'
                  } ${
                    verified
                      ? 'bg-[#ECFDF3]/55 dark:bg-[#0D2E1D]/60 border-[#16A34A]/35'
                      : 'bg-[#F5F8FF] dark:bg-[#17274A] border-[#D6E4FF] dark:border-[#223866] hover:border-[#1668DC]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {verified ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#16A34A] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <FileCheck2
                        className="w-4 h-4 text-[#526484] dark:text-[#9AB0D4] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-[#0B1B36] dark:text-white block truncate">
                        {tpl.label}
                      </span>
                      <span className="font-mono text-[10px] text-[#526484] dark:text-[#9AB0D4]">
                        {tpl.registerFormCode}
                      </span>
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                      verified
                        ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7] border border-[#16A34A]/30'
                        : 'bg-[#FFFBEB] dark:bg-[#332409] text-[#92400E] dark:text-[#FCD34D] border border-[#F59E0B]/40'
                    }`}
                  >
                    {!verified && <Clock className="w-3 h-3" aria-hidden="true" />}
                    {verified ? t.verified : t.pending}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pediatric Guardian Gate (age < 18) */}
      {isMinor && (
        <div
          role="region"
          aria-label="Pediatric Guardian Gate"
          className="p-3.5 rounded-[12px] bg-[#FFF1F0] dark:bg-[#3B1215]/70 border border-[#FF4D4F] flex flex-col gap-3"
        >
          <div className="flex items-center gap-2 text-[#B91C1C] dark:text-[#FCA5A5]">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-display text-xs sm:text-sm font-bold">
              {t.pediatricGuardianGate}
            </span>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
              {t.guardianName}
            </span>
            <input
              type="text"
              disabled={isAdmitted}
              value={admission.guardianName ?? ''}
              onChange={(e) => onUpdateGuardian({ guardianName: e.target.value })}
              placeholder={t.guardianNamePlaceholder}
              className="min-h-[44px] px-3 py-2 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#FF4D4F]/60 text-sm text-[#0B1B36] dark:text-white placeholder:text-[#526484]/70 focus:outline-none focus:ring-2 focus:ring-[#FF4D4F] disabled:opacity-75"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isAdmitted}
              aria-pressed={admission.guardianIdVerified}
              onClick={() =>
                onUpdateGuardian({
                  guardianIdVerified: !admission.guardianIdVerified,
                })
              }
              className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                isAdmitted ? 'cursor-default opacity-80' : 'cursor-pointer'
              } ${
                admission.guardianIdVerified
                  ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-[#16A34A] text-[#15803D] dark:text-[#6EE7B7]'
                  : 'bg-white dark:bg-[#101C36] border-[#FF4D4F]/50 text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              <span>{t.guardianIdVerified}</span>
              {admission.guardianIdVerified ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              disabled={isAdmitted}
              aria-pressed={admission.guardianSignatureCaptured}
              onClick={() =>
                onUpdateGuardian({
                  guardianSignatureCaptured: !admission.guardianSignatureCaptured,
                })
              }
              className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                isAdmitted ? 'cursor-default opacity-80' : 'cursor-pointer'
              } ${
                admission.guardianSignatureCaptured
                  ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-[#16A34A] text-[#15803D] dark:text-[#6EE7B7]'
                  : 'bg-white dark:bg-[#101C36] border-[#FF4D4F]/50 text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              <span>{t.signatureCaptured}</span>
              {admission.guardianSignatureCaptured ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Finalize Admission & Lock Bed CTA */}
      {isAdmitted ? (
        <div className="min-h-[48px] px-4 py-3 rounded-[12px] bg-[#ECFDF3] dark:bg-[#0D2E1D] border border-[#16A34A]/40 text-[#15803D] dark:text-[#6EE7B7] flex items-center justify-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {translateAdmissionStatus(admission.admissionStatus)} · {t.bedLockedSuffix}
          </span>
        </div>
      ) : (
        <button
          type="button"
          disabled={!canFinalize}
          onClick={onFinalizeAdmission}
          className={`min-h-[48px] w-full px-4 py-3 rounded-[12px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668DC] ${
            canFinalize
              ? 'bg-[#1668DC] hover:bg-[#1D74F5] text-white cursor-pointer'
              : 'bg-[#E1EAFF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4] cursor-not-allowed'
          }`}
        >
          {canFinalize ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{t.finalizeAdmissionCta}</span>
        </button>
      )}
    </div>
  );
};
