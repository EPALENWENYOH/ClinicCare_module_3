import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useClinicConfig } from '../context/ClinicConfigContext';
import { useLanguage } from '../context/LanguageContext';
import { getBedStatusStyles, THEME_CLASSES } from '../theme';
import type {
  BedStatus,
  DemographicRule,
  StaffRole,
} from '../types/track3';

type AdminTab = 'WARDS' | 'BEDS' | 'STAFF' | 'CHECKLIST';

const DEMOGRAPHIC_RULES: DemographicRule[] = [
  'PEDIATRIC',
  'MALE',
  'FEMALE',
  'MATERNITY',
];

const STAFF_ROLES: Array<{ value: StaffRole; label: string }> = [
  { value: 'WARD_NURSE', label: 'Ward Nurse' },
  { value: 'TRIAGE_NURSE', label: 'Triage Nurse' },
  { value: 'GENERAL_DOCTOR', label: 'General Doctor' },
  { value: 'SPECIALIST', label: 'Specialist' },
  { value: 'RECEPTION', label: 'Reception' },
  { value: 'ADMIN', label: 'Admin' },
];

const BED_STATUSES: BedStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'CLEANING',
  'MAINTENANCE',
];

export const AdminSetupScreen: React.FC = () => {
  const {
    wards,
    beds,
    staff,
    checklistTemplates,
    seeding,
    addWard,
    updateWard,
    toggleWardActive,
    deleteWard,
    addBed,
    updateBed,
    updateBedStatus,
    deleteBed,
    addStaffMember,
    updateStaffMember,
    toggleStaffActive,
    toggleFloatPool,
    deleteStaffMember,
    addChecklistTemplate,
    updateChecklistTemplate,
    toggleChecklistTemplateActive,
    deleteChecklistTemplate,
    loadSampleRegisterSetup,
    clearRegisterConfig,
  } = useClinicConfig();
  const {
    t,
    translateBedStatus,
    translateDemographicRule,
    translateStaffRole,
  } = useLanguage();

  const [subTab, setSubTab] = useState<AdminTab>('WARDS');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const topFormRef = useRef<HTMLDivElement | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const scrollToForm = () => {
    topFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // 1. Wards form state
  const [editingWardId, setEditingWardId] = useState<string | null>(null);
  const [wardName, setWardName] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [wardRule, setWardRule] = useState<DemographicRule>('PEDIATRIC');
  const [wardRate, setWardRate] = useState('35000');
  const [wardMinAge, setWardMinAge] = useState('0');
  const [wardMaxAge, setWardMaxAge] = useState('17');

  // 2. Beds form state
  const [selectedWardForBeds, setSelectedWardForBeds] = useState<string>(
    wards[0]?.wardId ?? ''
  );
  const [editingBedId, setEditingBedId] = useState<string | null>(null);
  const [roomLabel, setRoomLabel] = useState('');
  const [bedLabel, setBedLabel] = useState('');
  const [registerTag, setRegisterTag] = useState('');
  const [bedStatus, setBedStatus] = useState<BedStatus>('AVAILABLE');

  // 3. Staff form state
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [employeeCode, setEmployeeCode] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('WARD_NURSE');
  const [staffWardId, setStaffWardId] = useState<string>(wards[0]?.wardId ?? '');
  const [staffFloat, setStaffFloat] = useState(false);

  // 4. Checklist form state
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [docLabel, setDocLabel] = useState('');
  const [docCode, setDocCode] = useState('');
  const [docReqAll, setDocReqAll] = useState(true);
  const [docMinorsOnly, setDocMinorsOnly] = useState(false);

  useEffect(() => {
    if (
      wards.length > 0 &&
      !wards.some((w) => w.wardId === selectedWardForBeds)
    ) {
      setSelectedWardForBeds(wards[0].wardId);
    }
    if (
      wards.length > 0 &&
      staffWardId !== '' &&
      !wards.some((w) => w.wardId === staffWardId)
    ) {
      setStaffWardId(wards[0].wardId);
    }
  }, [selectedWardForBeds, staffWardId, wards]);

  const resetWardForm = () => {
    setEditingWardId(null);
    setWardName('');
    setWardCode('');
    setWardRule('PEDIATRIC');
    setWardRate('35000');
    setWardMinAge('0');
    setWardMaxAge('17');
  };

  const handleWardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardName.trim() || !wardCode.trim()) return;
    const minAgeNum = Number.parseInt(wardMinAge, 10) || 0;
    const maxAgeNum =
      wardMaxAge.trim() === '' ? null : Number.parseInt(wardMaxAge, 10);

    if (maxAgeNum !== null && maxAgeNum < minAgeNum) {
      showFeedback('error', t.maxAgeValidationError);
      return;
    }

    const payload = {
      displayName: wardName.trim(),
      registerCode: wardCode.trim().toUpperCase(),
      demographicRule: wardRule,
      minAge: minAgeNum,
      maxAge: maxAgeNum,
      dailyBedRateXaf: Number.parseInt(wardRate, 10) || 0,
      isActive: true,
    };

    if (editingWardId) {
      updateWard(editingWardId, payload);
    } else {
      addWard(payload);
    }
    showFeedback('success', t.configSavedNotice);
    resetWardForm();
  };

  const resetBedForm = () => {
    setEditingBedId(null);
    setRoomLabel('');
    setBedLabel('');
    setRegisterTag('');
    setBedStatus('AVAILABLE');
  };

  const handleBedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWardForBeds || !roomLabel.trim() || !bedLabel.trim()) return;
    const payload = {
      wardId: selectedWardForBeds,
      roomLabel: roomLabel.trim(),
      bedLabel: bedLabel.trim(),
      registerTag: registerTag.trim() || bedLabel.trim(),
      status: bedStatus,
    };

    if (editingBedId) {
      updateBed(editingBedId, payload);
    } else {
      addBed(payload);
    }
    showFeedback('success', t.configSavedNotice);
    resetBedForm();
  };

  const resetStaffForm = () => {
    setEditingStaffId(null);
    setEmployeeCode('');
    setStaffName('');
    setStaffRole('WARD_NURSE');
    setStaffWardId(wards[0]?.wardId ?? '');
    setStaffFloat(false);
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !employeeCode.trim()) return;
    const payload = {
      employeeCode: employeeCode.trim().toUpperCase(),
      fullName: staffName.trim(),
      role: staffRole,
      assignedWardId: staffWardId || null,
      isFloatNurse: staffRole === 'WARD_NURSE' ? staffFloat : false,
      isActive: true,
    };

    if (editingStaffId) {
      updateStaffMember(editingStaffId, payload);
    } else {
      addStaffMember(payload);
    }
    showFeedback('success', t.configSavedNotice);
    resetStaffForm();
  };

  const resetChecklistForm = () => {
    setEditingTemplateId(null);
    setDocLabel('');
    setDocCode('');
    setDocReqAll(true);
    setDocMinorsOnly(false);
  };

  const handleChecklistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docLabel.trim() || !docCode.trim()) return;
    const payload = {
      label: docLabel.trim(),
      registerFormCode: docCode.trim().toUpperCase(),
      requiredForAll: docMinorsOnly ? false : docReqAll,
      requiredForMinorsOnly: docMinorsOnly,
      isActive: true,
    };

    if (editingTemplateId) {
      updateChecklistTemplate(editingTemplateId, payload);
    } else {
      addChecklistTemplate(payload);
    }
    showFeedback('success', t.configSavedNotice);
    resetChecklistForm();
  };

  const handleSeedFirestore = async () => {
    const count = await loadSampleRegisterSetup();
    showFeedback(
      'success',
      count > 0 ? `${t.seededFeedback} (${count})` : t.seededFeedback
    );
  };

  const handleClearAll = async () => {
    await clearRegisterConfig();
    showFeedback('success', t.configDeletedNotice);
  };

  const bedsForSelectedWard = beds.filter(
    (b) => b.wardId === selectedWardForBeds
  );

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Top Facility Register Controls */}
      <section
        aria-label="Facility Register Setup Controls"
        className={`${THEME_CLASSES.card} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
      >
        <div>
          <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white">
            {t.adminTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#526484] dark:text-[#9AB0D4] mt-0.5">
            {t.adminSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedFirestore}
            className={`${THEME_CLASSES.primaryButton} whitespace-nowrap cursor-pointer disabled:opacity-60`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{seeding ? t.seedingBtn : t.loadSampleRegister}</span>
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className={`${THEME_CLASSES.secondaryButton} whitespace-nowrap cursor-pointer`}
          >
            <Trash2 className="w-4 h-4 text-[#FF4D4F]" aria-hidden="true" />
            <span>{t.clearAll}</span>
          </button>
        </div>
      </section>

      {/* 4 Admin Management Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Admin Setup Sections"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {(
          [
            { id: 'WARDS', label: t.subTabWards, count: wards.length, Icon: Building2 },
            { id: 'BEDS', label: t.subTabBeds, count: beds.length, Icon: BedDouble },
            { id: 'STAFF', label: t.subTabStaff, count: staff.length, Icon: Users },
            { id: 'CHECKLIST', label: t.subTabChecklist, count: checklistTemplates.length, Icon: ClipboardList },
          ] as const
        ).map(({ id, label, count, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(id);
                setFeedback(null);
              }}
              className={`min-h-[48px] px-3.5 py-2.5 rounded-[12px] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1668DC] text-white'
                  : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#0B1B36] dark:text-white hover:border-[#1668DC]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F5F8FF] dark:bg-[#17274A] text-[#526484] dark:text-[#9AB0D4]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div ref={topFormRef} />

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-2.5 rounded-[12px] border text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'error'
              ? 'bg-[#FFF1F0] dark:bg-[#3B1215]/80 border-[#FF4D4F] text-[#B91C1C] dark:text-[#FCA5A5]'
              : 'bg-[#ECFDF3] dark:bg-[#0D2E1D] border-[#16A34A]/45 text-[#15803D] dark:text-[#6EE7B7]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* TAB 1: WARDS & REGISTER MAPPING */}
      {subTab === 'WARDS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleWardSubmit}
            className={`${THEME_CLASSES.card} lg:col-span-5 p-4 sm:p-5 flex flex-col gap-3.5`}
          >
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {editingWardId ? t.editWardEntry : t.addWardFromRegister}
            </h2>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.registerWardName}
              </span>
              <input
                type="text"
                required
                value={wardName}
                onChange={(e) => setWardName(e.target.value)}
                placeholder={t.wardNamePlaceholder}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.registerCode}
                </span>
                <input
                  type="text"
                  required
                  value={wardCode}
                  onChange={(e) => setWardCode(e.target.value)}
                  placeholder="REG-PED"
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.dailyRateXaf}
                </span>
                <input
                  type="number"
                  min={0}
                  required
                  value={wardRate}
                  onChange={(e) => setWardRate(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1 sm:col-span-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.demographicRule}
                </span>
                <select
                  value={wardRule}
                  onChange={(e) => {
                    const nextRule = e.target.value as DemographicRule;
                    setWardRule(nextRule);
                    if (nextRule === 'PEDIATRIC') {
                      setWardMinAge('0');
                      setWardMaxAge('17');
                    } else {
                      setWardMinAge('18');
                      setWardMaxAge('');
                    }
                  }}
                  className="min-h-[44px] px-2.5 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
                >
                  {DEMOGRAPHIC_RULES.map((r) => (
                    <option key={r} value={r}>
                      {translateDemographicRule(r)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.minAge}
                </span>
                <input
                  type="number"
                  min={0}
                  value={wardMinAge}
                  onChange={(e) => setWardMinAge(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.maxAge}
                </span>
                <input
                  type="number"
                  min={0}
                  value={wardMaxAge}
                  onChange={(e) => setWardMaxAge(e.target.value)}
                  placeholder={t.noLimitPlaceholder}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white tabular-nums"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className={`${THEME_CLASSES.primaryButton} flex-1 cursor-pointer`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingWardId ? t.saveWard : t.addWard}</span>
              </button>
              {editingWardId && (
                <button
                  type="button"
                  onClick={resetWardForm}
                  className={THEME_CLASSES.secondaryButton}
                >
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <section className={`${THEME_CLASSES.card} lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3`}>
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.configuredWards} ({wards.length})
            </h2>

            {wards.length === 0 ? (
              <p className="text-sm text-[#526484] dark:text-[#9AB0D4] py-4">
                {t.noWardsConfiguredMsg}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {wards.map((ward) => (
                  <div
                    key={ward.wardId}
                    className={`${THEME_CLASSES.subCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                          {ward.displayName}
                        </span>
                        <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD]">
                          {ward.registerCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#E6FAFD] dark:bg-[#0B2D38] text-[#00687B] dark:text-[#67E8F9] text-[11px] font-semibold">
                          {translateDemographicRule(ward.demographicRule)}
                        </span>
                      </div>
                      <p className="text-xs text-[#526484] dark:text-[#9AB0D4] tabular-nums mt-0.5">
                        {t.ageWord} {ward.minAge}–{ward.maxAge ?? '+'} {t.yrs} ·{' '}
                        {ward.dailyBedRateXaf.toLocaleString()} {t.perDay}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWardId(ward.wardId);
                          setWardName(ward.displayName);
                          setWardCode(ward.registerCode);
                          setWardRule(ward.demographicRule);
                          setWardRate(String(ward.dailyBedRateXaf));
                          setWardMinAge(String(ward.minAge));
                          setWardMaxAge(
                            ward.maxAge === null ? '' : String(ward.maxAge)
                          );
                          scrollToForm();
                        }}
                        className="min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.edit}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWardActive(ward.wardId)}
                        className={`min-h-[38px] px-3 rounded-[10px] text-xs font-semibold cursor-pointer ${
                          ward.isActive
                            ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
                            : 'bg-[#FFF1F0] dark:bg-[#3B1215] text-[#B91C1C] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {ward.isActive ? t.active : t.inactive}
                      </button>

                      <button
                        type="button"
                        aria-label={`${t.deleteBtn} ${ward.displayName}`}
                        onClick={() => {
                          const ok = deleteWard(ward.wardId);
                          if (!ok) {
                            showFeedback('error', t.cannotDeleteWardWithBeds);
                          } else {
                            if (editingWardId === ward.wardId) resetWardForm();
                            showFeedback('success', t.configDeletedNotice);
                          }
                        }}
                        className="min-h-[38px] px-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#FF4D4F] text-[#FF4D4F] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ROOMS & BEDS */}
      {subTab === 'BEDS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleBedSubmit}
            className={`${THEME_CLASSES.card} lg:col-span-5 p-4 sm:p-5 flex flex-col gap-3.5`}
          >
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {editingBedId ? t.editRoomBed : t.addRoomBed}
            </h2>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.targetWard}
              </span>
              <select
                value={selectedWardForBeds}
                onChange={(e) => setSelectedWardForBeds(e.target.value)}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white"
              >
                {wards.length === 0 && <option value="">{t.noWardsOption}</option>}
                {wards.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    {w.displayName} ({w.registerCode})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.roomNameNumber}
              </span>
              <input
                type="text"
                required
                value={roomLabel}
                onChange={(e) => setRoomLabel(e.target.value)}
                placeholder={t.roomPlaceholder}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.bedLabelTitle}
                </span>
                <input
                  type="text"
                  required
                  value={bedLabel}
                  onChange={(e) => setBedLabel(e.target.value)}
                  placeholder={t.bedLabelPlaceholder}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.paperRegisterTag}
                </span>
                <input
                  type="text"
                  value={registerTag}
                  onChange={(e) => setRegisterTag(e.target.value)}
                  placeholder="P-201C"
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.initialStatus}
              </span>
              <select
                value={bedStatus}
                onChange={(e) => setBedStatus(e.target.value as BedStatus)}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white"
              >
                {BED_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {translateBedStatus(s)}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={!selectedWardForBeds}
                className={`${THEME_CLASSES.primaryButton} flex-1 cursor-pointer disabled:opacity-50`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingBedId ? t.saveBed : t.addBed}</span>
              </button>
              {editingBedId && (
                <button
                  type="button"
                  onClick={resetBedForm}
                  className={THEME_CLASSES.secondaryButton}
                >
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <section className={`${THEME_CLASSES.card} lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3`}>
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.bedsInSelectedWard} ({bedsForSelectedWard.length})
            </h2>

            {bedsForSelectedWard.length === 0 ? (
              <p className="text-sm text-[#526484] dark:text-[#9AB0D4] py-4">
                {t.noBedsForWard}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {bedsForSelectedWard.map((bed) => {
                  const styles = getBedStatusStyles(bed.status);
                  return (
                    <div
                      key={bed.bedId}
                      className={`${THEME_CLASSES.subCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                            {bed.bedLabel}
                          </span>
                          <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD]">
                            {bed.registerTag}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${styles.pillClass}`}
                          >
                            {translateBedStatus(bed.status)}
                          </span>
                        </div>
                        <span className="text-xs text-[#526484] dark:text-[#9AB0D4]">
                          {bed.roomLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={bed.bedLabel}
                          value={bed.status}
                          onChange={(e) =>
                            updateBedStatus(bed.bedId, e.target.value as BedStatus)
                          }
                          className="min-h-[38px] px-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold text-[#0B1B36] dark:text-white"
                        >
                          {BED_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {translateBedStatus(s)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingBedId(bed.bedId);
                            setSelectedWardForBeds(bed.wardId);
                            setRoomLabel(bed.roomLabel);
                            setBedLabel(bed.bedLabel);
                            setRegisterTag(bed.registerTag);
                            setBedStatus(bed.status);
                            scrollToForm();
                          }}
                          className="min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.edit}
                        </button>

                        <button
                          type="button"
                          aria-label={`${t.deleteBtn} ${bed.bedLabel}`}
                          onClick={() => {
                            const ok = deleteBed(bed.bedId);
                            if (!ok) {
                              showFeedback('error', t.cannotDeleteOccupiedBed);
                            } else {
                              if (editingBedId === bed.bedId) resetBedForm();
                              showFeedback('success', t.configDeletedNotice);
                            }
                          }}
                          className="min-h-[38px] px-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#FF4D4F] text-[#FF4D4F] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: NURSES & DOCTORS ROSTER */}
      {subTab === 'STAFF' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleStaffSubmit}
            className={`${THEME_CLASSES.card} lg:col-span-5 p-4 sm:p-5 flex flex-col gap-3.5`}
          >
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {editingStaffId ? t.editStaffMember : t.addNurseOrDoctor}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.employeeCode}
                </span>
                <input
                  type="text"
                  required
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="IDE-040"
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.fullNameInput}
                </span>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder={t.enterFullNamePlaceholder}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.roleLabel}
                </span>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {translateStaffRole(r.value)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                  {t.assignedWardLabel}
                </span>
                <select
                  value={staffWardId}
                  onChange={(e) => setStaffWardId(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm font-semibold text-[#0B1B36] dark:text-white"
                >
                  <option value="">{t.allUnassignedOption}</option>
                  {wards.map((w) => (
                    <option key={w.wardId} value={w.wardId}>
                      {w.displayName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {staffRole === 'WARD_NURSE' && (
              <button
                type="button"
                aria-pressed={staffFloat}
                onClick={() => setStaffFloat((prev) => !prev)}
                className={`min-h-[44px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  staffFloat
                    ? 'bg-[#E6FAFD] dark:bg-[#0B2D38] border-[#00B8D9] text-[#00687B] dark:text-[#67E8F9]'
                    : 'bg-[#F5F8FF] dark:bg-[#17274A] border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4]'
                }`}
              >
                <span>{t.floatPoolAccessAll}</span>
                <span>{staffFloat ? t.statusOn : t.statusOff}</span>
              </button>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className={`${THEME_CLASSES.primaryButton} flex-1 cursor-pointer`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingStaffId ? t.saveStaff : t.addStaff}</span>
              </button>
              {editingStaffId && (
                <button
                  type="button"
                  onClick={resetStaffForm}
                  className={THEME_CLASSES.secondaryButton}
                >
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <section className={`${THEME_CLASSES.card} lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3`}>
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.facilityStaffRoster} ({staff.length})
            </h2>

            {staff.length === 0 ? (
              <p className="text-sm text-[#526484] dark:text-[#9AB0D4] py-4">
                {t.noStaffConfigured}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {staff.map((member) => {
                  const assignedWard = wards.find(
                    (w) => w.wardId === member.assignedWardId
                  );
                  return (
                    <div
                      key={member.staffId}
                      className={`${THEME_CLASSES.subCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                            {member.fullName}
                          </span>
                          <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD]">
                            {member.employeeCode}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EBF3FF] dark:bg-[#101C36] text-[#1668DC] dark:text-[#93C5FD] text-[11px] font-semibold">
                            {translateStaffRole(member.role)}
                          </span>
                        </div>
                        <p className="text-xs text-[#526484] dark:text-[#9AB0D4] mt-0.5">
                          {t.wardPrefix} {assignedWard ? assignedWard.displayName : t.unassigned}
                          {member.isFloatNurse ? ` · ${t.floatPool}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {member.role === 'WARD_NURSE' && (
                          <button
                            type="button"
                            onClick={() => toggleFloatPool(member.staffId)}
                            className={`min-h-[38px] px-2.5 rounded-[10px] text-xs font-semibold cursor-pointer ${
                              member.isFloatNurse
                                ? 'bg-[#00B8D9] text-white'
                                : 'bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4]'
                            }`}
                          >
                            {member.isFloatNurse ? t.floatOnShort : t.floatOffShort}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setEditingStaffId(member.staffId);
                            setEmployeeCode(member.employeeCode);
                            setStaffName(member.fullName);
                            setStaffRole(member.role);
                            setStaffWardId(member.assignedWardId ?? '');
                            setStaffFloat(member.isFloatNurse);
                            scrollToForm();
                          }}
                          className="min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.edit}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleStaffActive(member.staffId)}
                          className={`min-h-[38px] px-3 rounded-[10px] text-xs font-semibold cursor-pointer ${
                            member.isActive
                              ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
                              : 'bg-[#FFF1F0] dark:bg-[#3B1215] text-[#B91C1C] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {member.isActive ? t.active : t.inactive}
                        </button>

                        <button
                          type="button"
                          aria-label={`${t.deleteBtn} ${member.fullName}`}
                          onClick={() => {
                            deleteStaffMember(member.staffId);
                            if (editingStaffId === member.staffId) resetStaffForm();
                            showFeedback('success', t.configDeletedNotice);
                          }}
                          className="min-h-[38px] px-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#FF4D4F] text-[#FF4D4F] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: ADMISSION REGISTER CHECKLIST */}
      {subTab === 'CHECKLIST' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleChecklistSubmit}
            className={`${THEME_CLASSES.card} lg:col-span-5 p-4 sm:p-5 flex flex-col gap-3.5`}
          >
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {editingTemplateId ? t.editChecklistDoc : t.addChecklistDoc}
            </h2>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.docLabelTitle}
              </span>
              <input
                type="text"
                required
                value={docLabel}
                onChange={(e) => setDocLabel(e.target.value)}
                placeholder={t.docLabelPlaceholder}
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] text-sm text-[#0B1B36] dark:text-white"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#526484] dark:text-[#9AB0D4]">
                {t.registerFormCode}
              </span>
              <input
                type="text"
                required
                value={docCode}
                onChange={(e) => setDocCode(e.target.value)}
                placeholder="FORM-ADM-01"
                className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866] font-mono text-sm text-[#0B1B36] dark:text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={docReqAll && !docMinorsOnly}
                onClick={() => {
                  setDocReqAll(true);
                  setDocMinorsOnly(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                  docReqAll && !docMinorsOnly
                    ? 'bg-[#1668DC] text-white border-[#1668DC]'
                    : 'bg-[#F5F8FF] dark:bg-[#17274A] border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4]'
                }`}
              >
                {t.allAdmissionsBtn}
              </button>

              <button
                type="button"
                aria-pressed={docMinorsOnly}
                onClick={() => {
                  setDocMinorsOnly(true);
                  setDocReqAll(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                  docMinorsOnly
                    ? 'bg-[#FF4D4F] text-white border-[#FF4D4F]'
                    : 'bg-[#F5F8FF] dark:bg-[#17274A] border-[#D6E4FF] dark:border-[#223866] text-[#526484] dark:text-[#9AB0D4]'
                }`}
              >
                {t.minorsOnlyBtn}
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className={`${THEME_CLASSES.primaryButton} flex-1 cursor-pointer`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingTemplateId ? t.saveDoc : t.addDoc}</span>
              </button>
              {editingTemplateId && (
                <button
                  type="button"
                  onClick={resetChecklistForm}
                  className={THEME_CLASSES.secondaryButton}
                >
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <section className={`${THEME_CLASSES.card} lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3`}>
            <h2 className="font-display text-base font-bold text-[#0B1B36] dark:text-white">
              {t.checklistTemplatesTitle} ({checklistTemplates.length})
            </h2>

            {checklistTemplates.length === 0 ? (
              <p className="text-sm text-[#526484] dark:text-[#9AB0D4] py-4">
                {t.noChecklistTemplates}
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {checklistTemplates.map((tpl) => (
                  <div
                    key={tpl.templateId}
                    className={`${THEME_CLASSES.subCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#0B1B36] dark:text-white">
                          {tpl.label}
                        </span>
                        <span className="font-mono text-xs text-[#1668DC] dark:text-[#93C5FD]">
                          {tpl.registerFormCode}
                        </span>
                      </div>
                      <span className="text-xs text-[#526484] dark:text-[#9AB0D4]">
                        {tpl.requiredForMinorsOnly
                          ? t.reqMinorsOnly
                          : tpl.requiredForAll
                            ? t.reqAllAdmissions
                            : t.optionalLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTemplateId(tpl.templateId);
                          setDocLabel(tpl.label);
                          setDocCode(tpl.registerFormCode);
                          setDocReqAll(tpl.requiredForAll);
                          setDocMinorsOnly(tpl.requiredForMinorsOnly);
                          scrollToForm();
                        }}
                        className="min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.edit}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleChecklistTemplateActive(tpl.templateId)
                        }
                        className={`min-h-[38px] px-3 rounded-[10px] text-xs font-semibold cursor-pointer ${
                          tpl.isActive
                            ? 'bg-[#ECFDF3] dark:bg-[#0D2E1D] text-[#15803D] dark:text-[#6EE7B7]'
                            : 'bg-[#FFF1F0] dark:bg-[#3B1215] text-[#B91C1C] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {tpl.isActive ? t.active : t.inactive}
                      </button>

                      <button
                        type="button"
                        aria-label={`${t.deleteBtn} ${tpl.label}`}
                        onClick={() => {
                          deleteChecklistTemplate(tpl.templateId);
                          if (editingTemplateId === tpl.templateId) {
                            resetChecklistForm();
                          }
                          showFeedback('success', t.configDeletedNotice);
                        }}
                        className="min-h-[38px] px-2.5 rounded-[10px] bg-white dark:bg-[#101C36] border border-[#D6E4FF] dark:border-[#223866] hover:border-[#FF4D4F] text-[#FF4D4F] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
