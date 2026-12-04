# Clinic Care Track 3 — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Verification Gate:** All reads and writes across clinical and facility collections require an authenticated Google user with `request.auth.token.email_verified == true`. Unverified or unauthenticated requests receive `PERMISSION_DENIED`.
2. **Owner & Admin Isolation (No Blanket Reads):** Every document in `wards`, `beds`, `staff`, `checklistTemplates`, `patients`, `admissions`, `wardMarCharts`, and `documentsPrints` stores an immutable `ownerUid` matching the creator's `request.auth.uid` on `create`. List queries and single-document reads enforce `isAdmin() || resource.data.ownerUid == request.auth.uid` with zero `get()`/`exists()` calls inside `allow list`.
3. **Bootstrapped Admin Privilege:** Only verified `epalemactec@gmail.com` or UIDs registered in `/admins/{uid}` satisfy `isAdmin()`. Self-promotion to `/admins/{uid}` is strictly forbidden.
4. **Temporal & ID Integrity:** All document IDs (`wardId`, `bedId`, `staffId`, `templateId`, `mrn`, `admissionId`, `chartId`, `docId`) match `^[a-zA-Z0-9_\-]+$` (1–128 chars). All `createdAt` and `updatedAt` timestamps must equal `request.time` (`serverTimestamp()`), and `createdAt` is immutable after creation.
5. **Relational & Transactional Atomicity (`getAfter`):**
   - Creating a `bed` requires `exists(/databases/$(database)/documents/wards/$(incoming().wardId))`.
   - Creating an `admission` requires `exists(/databases/$(database)/documents/patients/$(incoming().mrn))`.
   - Creating a `wardMarChart` or `documentsPrint` requires `exists(/databases/$(database)/documents/admissions/$(incoming().admissionId))`.
   - Finalizing an admission (`PENDING_DOCS` -> `ADMITTED`) requires an atomic transaction that updates `/beds/{bedId}` to `status == 'OCCUPIED'` and `currentAdmissionId == admissionId`.
   - Discharging an admission (`ADMITTED` -> `DISCHARGED`) requires `balanceDueXaf == 0 || insuranceCleared == true` AND an atomic transaction updating `/beds/{bedId}` to `status == 'CLEANING'` and `currentAdmissionId == null`.
6. **Terminal State Locking:** Once an admission reaches `admissionStatus == 'DISCHARGED'`, non-admin clients cannot modify any field on that admission.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Ward Creation:** Write `/wards/ward-ped` with `request.auth == null`. Expect `PERMISSION_DENIED`.
2. **Unverified Email Spoof Admin Read:** Read `/patients/CC-2026-0842` with `email: "epalemactec@gmail.com"` and `email_verified: false`. Expect `PERMISSION_DENIED`.
3. **Cross-Tenant Identity Spoofing:** Create `/patients/CC-2026-9999` as `uid-A` with `ownerUid: "uid-B"`. Expect `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation:** Create `/admins/uid-attacker` as `uid-attacker`. Expect `PERMISSION_DENIED`.
5. **Ghost Field / Shadow Update:** Update `/wards/ward-ped` adding extra field `shadowOverride: true`. Expect `PERMISSION_DENIED`.
6. **Client-Forged Timestamp:** Create `/staff/st-1` with client ISO/Date timestamp instead of `request.time`. Expect `PERMISSION_DENIED`.
7. **ID Poisoning / Path Oversize:** Create `/beds/bed..invalid$$123` or 300-char ID. Expect `PERMISSION_DENIED`.
8. **Denial-of-Wallet Oversized Array:** Create `/patients/CC-2026-9001` with 25 allergies (`allergies.size() > 20`) or 5KB string. Expect `PERMISSION_DENIED`.
9. **Orphaned Bed Creation:** Create `/beds/bed-orphan` pointing to non-existent `wardId: "ward-missing"`. Expect `PERMISSION_DENIED`.
10. **Non-Atomic Bed Occupancy Bypass:** Update `/beds/bed-ped-201-a` to `status: "OCCUPIED"` without atomically updating `/admissions/{admissionId}` to `ADMITTED`. Expect `PERMISSION_DENIED`.
11. **Billing Gate Bypass on Discharge:** Update `/admissions/ADM-2026-0839` from `ADMITTED` to `DISCHARGED` while `balanceDueXaf: 75000` and `insuranceCleared: false`. Expect `PERMISSION_DENIED`.
12. **Terminal State Mutation:** Update `balanceDueXaf` or `bedId` on an admission already in `admissionStatus: "DISCHARGED"` as a non-admin user. Expect `PERMISSION_DENIED`.

## 3. Conflict Report Matrix
| Collection | Identity Spoofing | State Shortcutting | Resource Poisoning | Validation Helper |
|---|---|---|---|---|
| `wards` | Blocked (`ownerUid == request.auth.uid`) | N/A (`isActive` boolean) | Blocked (`.size()` on all strings) | `isValidWard` |
| `beds` | Blocked (`ownerUid == request.auth.uid`) | Blocked (`getAfter` on OCCUPIED/CLEANING) | Blocked (`isValidId` + string sizes) | `isValidBed` |
| `staff` | Blocked (`ownerUid == request.auth.uid`) | N/A | Blocked (`.size()` on all strings) | `isValidStaff` |
| `checklistTemplates` | Blocked (`ownerUid == request.auth.uid`) | N/A | Blocked (`.size()` on all strings) | `isValidChecklistTemplate` |
| `patients` | Blocked (`ownerUid == request.auth.uid`) | N/A | Blocked (`allergies.size() <= 20` + element check) | `isValidPatient` |
| `admissions` | Blocked (`ownerUid == request.auth.uid`) | Blocked (Billing + `getAfter` + Terminal Lock) | Blocked (`docVerifications.size() <= 30`) | `isValidAdmission` |
| `wardMarCharts` | Blocked (`ownerUid == request.auth.uid`) | Blocked (`exists(admissionId)`) | Blocked (`vitalsHistory <= 200`, `medications <= 50`) | `isValidWardMarChart` |
| `documentsPrints` | Blocked (`ownerUid == request.auth.uid`) | Blocked (Immutable after create) | Blocked (`.size()` on all strings) | `isValidDocumentPrint` |


## 4. Phase 5 Red Team Audit & Delta Report
- **Cost-Optimization Patch (`allow list`):** Replaced `isAdmin() || isOwnerResource()` in all 8 `allow list` rules with `isBootstrappedAdmin() || isOwnerResource()` so `list` queries never invoke `exists(/admins/...)` (0 DB lookups per list evaluation).
- **Static Validation Evaluation Order (`hasValidOwnerUid`):** Removed `isAdmin()` from `hasValidOwnerUid(data)` so all `isValid[Entity](incoming())` helpers remain 100% static (0 DB reads) while `allow create` enforces `incoming().ownerUid == request.auth.uid` and `allow update` enforces `incoming().ownerUid == existing().ownerUid`.
- **Sequential Seed Batching:** `seedClinicRegisterToFirestore` commits parent entities (`wards`, `staff`, `checklistTemplates`, `patients`) before dependent entities (`beds`, `admissions`) and child records (`wardMarCharts`) so `exists(...)` relational invariants pass without relaxing rules.
