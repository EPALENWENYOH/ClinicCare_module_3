import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  clearFacilityConfigDocs,
  createBedDoc,
  createChecklistTemplateDoc,
  createStaffDoc,
  createWardDoc,
  deleteBedDoc,
  deleteChecklistTemplateDoc,
  deleteStaffDoc,
  deleteWardDoc,
  subscribeCollection,
  updateBedDoc,
  updateBedStatusDoc,
  updateChecklistTemplateDoc,
  updateStaffDoc,
  updateWardDoc,
} from '../firebase/clinicService';
import { FIRESTORE_COLLECTIONS } from '../firebase/collections';
import { seedClinicRegisterToFirestore } from '../firebase/firebaseConfig';
import type {
  BedConfig,
  BedStatus,
  ChecklistTemplateItem,
  StaffMember,
  WardConfig,
} from '../types/track3';
import { useFirebase } from './FirebaseContext';

export {
  SAMPLE_BEDS_REGISTER,
  SAMPLE_CHECKLIST_TEMPLATES,
  SAMPLE_STAFF_REGISTER,
  SAMPLE_WARDS_REGISTER,
} from '../data/sampleRegister';

interface ClinicConfigContextValue {
  wards: WardConfig[];
  beds: BedConfig[];
  staff: StaffMember[];
  checklistTemplates: ChecklistTemplateItem[];
  loadingConfig: boolean;
  seeding: boolean;
  // Ward CRUD
  addWard: (input: Omit<WardConfig, 'wardId'>) => void;
  updateWard: (wardId: string, patch: Partial<Omit<WardConfig, 'wardId'>>) => void;
  toggleWardActive: (wardId: string) => void;
  deleteWard: (wardId: string) => boolean;
  // Bed CRUD
  addBed: (input: Omit<BedConfig, 'bedId'>) => void;
  updateBed: (bedId: string, patch: Partial<Omit<BedConfig, 'bedId'>>) => void;
  updateBedStatus: (bedId: string, status: BedStatus) => void;
  deleteBed: (bedId: string) => boolean;
  // Staff CRUD
  addStaffMember: (input: Omit<StaffMember, 'staffId'>) => void;
  updateStaffMember: (
    staffId: string,
    patch: Partial<Omit<StaffMember, 'staffId'>>
  ) => void;
  toggleStaffActive: (staffId: string) => void;
  toggleFloatPool: (staffId: string) => void;
  deleteStaffMember: (staffId: string) => void;
  // Checklist Template CRUD
  addChecklistTemplate: (input: Omit<ChecklistTemplateItem, 'templateId'>) => void;
  updateChecklistTemplate: (
    templateId: string,
    patch: Partial<Omit<ChecklistTemplateItem, 'templateId'>>
  ) => void;
  toggleChecklistTemplateActive: (templateId: string) => void;
  deleteChecklistTemplate: (templateId: string) => void;
  // Firestore seed & clear helpers
  loadSampleRegisterSetup: () => Promise<number>;
  clearRegisterConfig: () => Promise<void>;
}

const ClinicConfigContext = createContext<ClinicConfigContextValue | null>(null);

export const ClinicConfigProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, authReady, isAdminUser, reportPendingWrites } = useFirebase();

  const [wards, setWards] = useState<WardConfig[]>([]);
  const [beds, setBeds] = useState<BedConfig[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [checklistTemplates, setChecklistTemplates] = useState<
    ChecklistTemplateItem[]
  >([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setWards([]);
      setBeds([]);
      setStaff([]);
      setChecklistTemplates([]);
      setLoadingConfig(false);
      return;
    }

    setLoadingConfig(true);
    let wardsLoaded = false;
    let bedsLoaded = false;
    let staffLoaded = false;
    let templatesLoaded = false;

    const checkDone = () => {
      if (wardsLoaded && bedsLoaded && staffLoaded && templatesLoaded) {
        setLoadingConfig(false);
      }
    };

    const unsubWards = subscribeCollection<WardConfig>(
      FIRESTORE_COLLECTIONS.WARDS,
      user,
      (items, pending) => {
        setWards(
          [...items].sort((a, b) => a.registerCode.localeCompare(b.registerCode))
        );
        reportPendingWrites(pending);
        wardsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubBeds = subscribeCollection<BedConfig>(
      FIRESTORE_COLLECTIONS.BEDS,
      user,
      (items, pending) => {
        setBeds(
          [...items].sort((a, b) => a.registerTag.localeCompare(b.registerTag))
        );
        reportPendingWrites(pending);
        bedsLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubStaff = subscribeCollection<StaffMember>(
      FIRESTORE_COLLECTIONS.STAFF,
      user,
      (items, pending) => {
        setStaff(
          [...items].sort((a, b) => a.employeeCode.localeCompare(b.employeeCode))
        );
        reportPendingWrites(pending);
        staffLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    const unsubTemplates = subscribeCollection<ChecklistTemplateItem>(
      FIRESTORE_COLLECTIONS.CHECKLIST_TEMPLATES,
      user,
      (items, pending) => {
        setChecklistTemplates(
          [...items].sort((a, b) =>
            a.registerFormCode.localeCompare(b.registerFormCode)
          )
        );
        reportPendingWrites(pending);
        templatesLoaded = true;
        checkDone();
      },
      setAsyncError
    );

    return () => {
      unsubWards();
      unsubBeds();
      unsubStaff();
      unsubTemplates();
    };
  }, [authReady, reportPendingWrites, user]);

  const addWard = useCallback(
    (input: Omit<WardConfig, 'wardId'>) => {
      if (!user) return;
      void createWardDoc(user, input).catch(setAsyncError);
    },
    [user]
  );

  const updateWard = useCallback(
    (wardId: string, patch: Partial<Omit<WardConfig, 'wardId'>>) => {
      void updateWardDoc(wardId, patch).catch(setAsyncError);
    },
    []
  );

  const toggleWardActive = useCallback(
    (wardId: string) => {
      const target = wards.find((w) => w.wardId === wardId);
      if (!target) return;
      void updateWardDoc(wardId, { isActive: !target.isActive }).catch(
        setAsyncError
      );
    },
    [wards]
  );

  const deleteWard = useCallback(
    (wardId: string): boolean => {
      const hasBeds = beds.some((b) => b.wardId === wardId);
      if (hasBeds) return false;
      void deleteWardDoc(wardId).catch(setAsyncError);
      return true;
    },
    [beds]
  );

  const addBed = useCallback(
    (input: Omit<BedConfig, 'bedId'>) => {
      if (!user) return;
      void createBedDoc(user, input).catch(setAsyncError);
    },
    [user]
  );

  const updateBed = useCallback(
    (bedId: string, patch: Partial<Omit<BedConfig, 'bedId'>>) => {
      void updateBedDoc(bedId, patch).catch(setAsyncError);
    },
    []
  );

  const updateBedStatus = useCallback((bedId: string, status: BedStatus) => {
    void updateBedStatusDoc(bedId, status).catch(setAsyncError);
  }, []);

  const deleteBed = useCallback(
    (bedId: string): boolean => {
      const target = beds.find((b) => b.bedId === bedId);
      if (!target || target.status === 'OCCUPIED') return false;
      void deleteBedDoc(bedId).catch(setAsyncError);
      return true;
    },
    [beds]
  );

  const addStaffMember = useCallback(
    (input: Omit<StaffMember, 'staffId'>) => {
      if (!user) return;
      void createStaffDoc(user, input).catch(setAsyncError);
    },
    [user]
  );

  const updateStaffMember = useCallback(
    (staffId: string, patch: Partial<Omit<StaffMember, 'staffId'>>) => {
      void updateStaffDoc(staffId, patch).catch(setAsyncError);
    },
    []
  );

  const toggleStaffActive = useCallback(
    (staffId: string) => {
      const target = staff.find((s) => s.staffId === staffId);
      if (!target) return;
      void updateStaffDoc(staffId, { isActive: !target.isActive }).catch(
        setAsyncError
      );
    },
    [staff]
  );

  const toggleFloatPool = useCallback(
    (staffId: string) => {
      const target = staff.find((s) => s.staffId === staffId);
      if (!target) return;
      void updateStaffDoc(staffId, {
        isFloatNurse: !target.isFloatNurse,
      }).catch(setAsyncError);
    },
    [staff]
  );

  const deleteStaffMember = useCallback((staffId: string) => {
    void deleteStaffDoc(staffId).catch(setAsyncError);
  }, []);

  const addChecklistTemplate = useCallback(
    (input: Omit<ChecklistTemplateItem, 'templateId'>) => {
      if (!user) return;
      void createChecklistTemplateDoc(user, input).catch(setAsyncError);
    },
    [user]
  );

  const updateChecklistTemplate = useCallback(
    (
      templateId: string,
      patch: Partial<Omit<ChecklistTemplateItem, 'templateId'>>
    ) => {
      void updateChecklistTemplateDoc(templateId, patch).catch(setAsyncError);
    },
    []
  );

  const toggleChecklistTemplateActive = useCallback(
    (templateId: string) => {
      const target = checklistTemplates.find(
        (t) => t.templateId === templateId
      );
      if (!target) return;
      void updateChecklistTemplateDoc(templateId, {
        isActive: !target.isActive,
      }).catch(setAsyncError);
    },
    [checklistTemplates]
  );

  const deleteChecklistTemplate = useCallback((templateId: string) => {
    void deleteChecklistTemplateDoc(templateId).catch(setAsyncError);
  }, []);

  const loadSampleRegisterSetup = useCallback(async (): Promise<number> => {
    if (!user) return 0;
    setSeeding(true);
    try {
      const res = await seedClinicRegisterToFirestore(user.uid, isAdminUser);
      return res.seededCount;
    } catch (err) {
      if (err instanceof Error) setAsyncError(err);
      return 0;
    } finally {
      setSeeding(false);
    }
  }, [isAdminUser, user]);

  const clearRegisterConfig = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      await clearFacilityConfigDocs(user);
    } catch (err) {
      if (err instanceof Error) setAsyncError(err);
    }
  }, [user]);

  return (
    <ClinicConfigContext.Provider
      value={{
        wards,
        beds,
        staff,
        checklistTemplates,
        loadingConfig,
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
      }}
    >
      {children}
    </ClinicConfigContext.Provider>
  );
};

export function useClinicConfig(): ClinicConfigContextValue {
  const ctx = useContext(ClinicConfigContext);
  if (!ctx) {
    throw new Error('useClinicConfig must be used within ClinicConfigProvider');
  }
  return ctx;
}
