import { jsPDF } from 'jspdf';
import type { AppLanguage, TranslationDict } from '../context/LanguageContext';
import type {
  AdmissionStatus,
  BedConfig,
  BedStatus,
  BillingClearance,
  Patient,
  StaffMember,
  WardConfig,
  WardMarChart,
  Admission,
} from '../types/track3';

export interface PdfExportPayload {
  patient: Patient;
  admission: Admission;
  bed: BedConfig | null;
  ward: WardConfig | null;
  chart?: WardMarChart;
  billing?: BillingClearance;
  staff: StaffMember[];
  language: AppLanguage;
  t: TranslationDict;
  translateAdmissionStatus: (status: AdmissionStatus) => string;
  translateBedStatus: (status: BedStatus) => string;
}

/**
 * jsPDF built-in Helvetica uses WinAnsi/Latin-1 encoding; replace non-Latin-1
 * punctuation (em-dashes, smart quotes, etc.) so French/English text renders cleanly.
 */
function pdfSafe(input: string): string {
  return input
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=');
}

export function formatLocalizedTimestamp(
  iso: string | undefined,
  language: AppLanguage,
  pendingLabel: string
): string {
  if (!iso) return pendingLabel;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function downloadA4SummaryPdf(payload: PdfExportPayload): string {
  const {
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
  } = payload;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const isDischarged = admission.admissionStatus === 'DISCHARGED';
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

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(22, 104, 220);
  doc.text(pdfSafe(t.a4BrandHeader), margin, y);

  doc.setFontSize(10);
  doc.setTextColor(11, 27, 54);
  doc.text(pdfSafe(patient.mrn), pageWidth - margin, y, { align: 'right' });

  y += 6;
  doc.setFontSize(16);
  doc.text(
    pdfSafe(isDischarged ? t.a4DischargeTitle : t.a4AdmissionTitle),
    margin,
    y
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 100, 132);
  doc.text(pdfSafe(admission.admissionId), pageWidth - margin, y, {
    align: 'right',
  });

  y += 5;
  doc.text(pdfSafe(t.a4Subtitle), margin, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 104, 220);
  doc.text(
    pdfSafe(`${t.statusPrefix} ${translateAdmissionStatus(admission.admissionStatus)}`),
    pageWidth - margin,
    y,
    { align: 'right' }
  );

  y += 4;
  doc.setDrawColor(22, 104, 220);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  // Two-column boxes: Demographics & Ward Placement
  const colGap = 6;
  const colW = (contentWidth - colGap) / 2;
  const boxH = 44;

  // Left Box
  doc.setFillColor(245, 248, 255);
  doc.setDrawColor(214, 228, 255);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, colW, boxH, 3, 3, 'FD');

  // Right Box
  const rightX = margin + colW + colGap;
  doc.roundedRect(rightX, y, colW, boxH, 3, 3, 'FD');

  const drawKvRow = (
    x: number,
    rowY: number,
    w: number,
    label: string,
    value: string,
    valColor: [number, number, number] = [11, 27, 54]
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 100, 132);
    doc.text(pdfSafe(label), x + 3, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...valColor);
    const maxValW = w * 0.56;
    const clipped = doc.splitTextToSize(pdfSafe(value), maxValW)[0] ?? '';
    doc.text(clipped, x + w - 3, rowY, { align: 'right' });
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(22, 104, 220);
  doc.text(pdfSafe(t.patientDemographics), margin + 3, y + 6);
  doc.text(pdfSafe(t.wardPlacementCareTeam), rightX + 3, y + 6);

  drawKvRow(margin, y + 13, colW, t.fullNameLabel, patient.fullName);
  drawKvRow(
    margin,
    y + 19.5,
    colW,
    t.ageSexCol,
    `${patient.age} ${t.yrs} - ${patient.sex === 'FEMALE' ? t.female : t.male}`
  );
  drawKvRow(margin, y + 26, colW, t.dobLabel, patient.dob);
  drawKvRow(
    margin,
    y + 32.5,
    colW,
    t.weightCol,
    `${patient.weightKg.toFixed(1)} kg`
  );
  drawKvRow(
    margin,
    y + 39,
    colW,
    t.allergiesCol,
    allergyText,
    patient.allergies.length > 0 ? [185, 28, 28] : [21, 128, 61]
  );

  drawKvRow(
    rightX,
    y + 13,
    colW,
    t.assignedWardCol,
    ward ? `${ward.displayName} (${ward.registerCode})` : t.pendingWard
  );
  drawKvRow(
    rightX,
    y + 19.5,
    colW,
    t.assignedBedCol,
    bed
      ? `${bed.roomLabel} - ${bed.bedLabel} (${translateBedStatus(bed.status)})`
      : t.unassigned
  );
  drawKvRow(rightX, y + 26, colW, t.admittingSpecialist, specialistName);
  drawKvRow(rightX, y + 32.5, colW, t.wardGeneralDoctor, genDoctorName);
  drawKvRow(
    rightX,
    y + 39,
    colW,
    isDischarged ? t.dischargedAtCol : t.admittedAtCol,
    formatLocalizedTimestamp(
      isDischarged ? admission.dischargedAt : admission.admittedAt,
      language,
      t.pending
    )
  );

  y += boxH + 6;

  // Pediatric Guardian Box (if minor)
  if (patient.age < 18) {
    const guardianOk =
      Boolean(admission.guardianName?.trim()) &&
      admission.guardianIdVerified &&
      admission.guardianSignatureCaptured;
    doc.setFillColor(
      guardianOk ? 236 : 255,
      guardianOk ? 253 : 241,
      guardianOk ? 243 : 240
    );
    doc.setDrawColor(
      guardianOk ? 22 : 255,
      guardianOk ? 163 : 77,
      guardianOk ? 74 : 79
    );
    doc.roundedRect(margin, y, contentWidth, 16, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(
      guardianOk ? 21 : 185,
      guardianOk ? 128 : 28,
      guardianOk ? 61 : 28
    );
    doc.text(pdfSafe(t.guardianSummaryTitle), margin + 3, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(11, 27, 54);
    const guardianDisplay = admission.guardianName?.trim() || t.unassigned;
    const statusSummary = guardianOk
      ? t.guardianVerifiedSummary
      : t.guardianPendingSummary;
    doc.text(
      pdfSafe(`${t.guardianName}: ${guardianDisplay}  |  ${statusSummary}`),
      margin + 3,
      y + 12
    );
    y += 22;
  }

  // Vitals & MAR section
  if (chart) {
    doc.setDrawColor(214, 228, 255);
    doc.setFillColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(11, 27, 54);
    doc.text(pdfSafe(t.latestVitalsMedSummary), margin, y + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 100, 132);
    doc.text(
      pdfSafe(`${t.recordedPrefix} ${chart.vitals.recordedAt}`),
      pageWidth - margin,
      y + 4,
      { align: 'right' }
    );
    y += 7;

    // 4 vitals tiles
    const tileGap = 4;
    const tileW = (contentWidth - tileGap * 3) / 4;
    const vitalsItems = [
      { label: t.bloodPressure, val: `${chart.vitals.bp} mmHg` },
      { label: t.temperature, val: `${chart.vitals.tempC} °C` },
      { label: t.pulseTitle, val: `${chart.vitals.pulse} bpm` },
      { label: t.spo2Title, val: `${chart.vitals.spo2}%` },
    ];
    vitalsItems.forEach((item, idx) => {
      const tx = margin + idx * (tileW + tileGap);
      doc.setFillColor(245, 248, 255);
      doc.setDrawColor(214, 228, 255);
      doc.roundedRect(tx, y, tileW, 14, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(82, 100, 132);
      doc.text(pdfSafe(item.label), tx + 2.5, y + 5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(11, 27, 54);
      doc.text(pdfSafe(item.val), tx + 2.5, y + 11);
    });
    y += 20;

    // Medications Table
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 100, 132);
    doc.text(pdfSafe(t.medicationCol), margin, y);
    doc.text(pdfSafe(t.doseRouteCol), margin + 62, y);
    doc.text(pdfSafe(t.scheduleCol), margin + 105, y);
    doc.text(pdfSafe(t.statusCol), pageWidth - margin, y, { align: 'right' });

    y += 2;
    doc.setDrawColor(214, 228, 255);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    chart.medications.forEach((med) => {
      if (y > 245) {
        doc.addPage();
        y = 18;
      }
      const signedName = med.signedByStaffId
        ? staff.find((s) => s.staffId === med.signedByStaffId)?.fullName ??
          med.signedByStaffId
        : '-';
      const statusText =
        med.status === 'GIVEN'
          ? `${t.givenWord} ${med.givenAt ?? ''} (${signedName})`
          : t.scheduledDue;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(11, 27, 54);
      doc.text(pdfSafe(med.name).slice(0, 32), margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(82, 100, 132);
      doc.text(pdfSafe(`${med.dose} - ${med.route}`), margin + 62, y);
      doc.text(pdfSafe(med.scheduledTime), margin + 105, y);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(
        med.status === 'GIVEN' ? 21 : 146,
        med.status === 'GIVEN' ? 128 : 64,
        med.status === 'GIVEN' ? 61 : 14
      );
      doc.text(pdfSafe(statusText).slice(0, 34), pageWidth - margin, y, {
        align: 'right',
      });

      y += 3;
      doc.setDrawColor(235, 241, 255);
      doc.line(margin, y, pageWidth - margin, y);
      y += 5;
    });

    y += 3;
  }

  // Billing Clearance Footer
  if (billing) {
    if (y > 250) {
      doc.addPage();
      y = 18;
    }
    doc.setFillColor(245, 248, 255);
    doc.setDrawColor(214, 228, 255);
    doc.roundedRect(margin, y, contentWidth, 12, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 100, 132);
    doc.text(pdfSafe(t.billingClearanceStatus), margin + 3, y + 7.5);

    const isCleared = billing.balanceDueXaf === 0 || billing.insuranceCleared;
    doc.setTextColor(isCleared ? 21 : 185, isCleared ? 128 : 28, isCleared ? 61 : 28);
    const billingStatus = isCleared
      ? t.clearedZeroBalance
      : `${t.balanceDueCaps} - ${billing.balanceDueXaf.toLocaleString()} ${t.fcfa}`;
    doc.text(pdfSafe(billingStatus), pageWidth - margin - 3, y + 7.5, {
      align: 'right',
    });
    y += 20;
  }

  // Sign-off Footer
  if (y > 262) {
    doc.addPage();
    y = 18;
  }
  doc.setDrawColor(214, 228, 255);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  const signW = (contentWidth - 12) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(11, 27, 54);
  doc.text(pdfSafe(t.attendingPhysicianSignOff), margin, y);
  doc.text(pdfSafe(t.wardNursingVerification), margin + signW + 12, y);

  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(82, 100, 132);
  doc.text(pdfSafe(`${specialistName} / ${genDoctorName}`), margin, y);
  doc.text(pdfSafe(assignedNurseName), margin + signW + 12, y);

  y += 2;
  doc.line(margin, y, margin + signW, y);
  doc.line(margin + signW + 12, y, pageWidth - margin, y);

  const fileName = `ClinicCare-A4-${patient.mrn}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function downloadWristbandPdf(payload: PdfExportPayload): string {
  const {
    patient,
    admission,
    bed,
    ward,
    staff,
    t,
    translateAdmissionStatus,
  } = payload;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const margin = 16;
  const bandW = 265;
  const bandH = 68;
  const y = 24;

  const specialistName =
    staff.find((s) => s.staffId === admission.admittingSpecialistId)?.fullName ??
    t.unassigned;
  const genDoctorName =
    staff.find((s) => s.staffId === admission.wardGenDoctorId)?.fullName ??
    t.unassigned;

  // Outer dashed wristband border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(143, 163, 199);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([3, 2], 0);
  doc.roundedRect(margin, y, bandW, bandH, 4, 4, 'FD');
  doc.setLineDashPattern([], 0);

  // Top strip
  doc.setFillColor(22, 104, 220);
  doc.roundedRect(margin + 6, y + 6, 56, 7, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfSafe('SANTÉ PLUS POLYCLINIC'), margin + 8.5, y + 10.8);

  doc.setTextColor(82, 100, 132);
  doc.setFontSize(9);
  doc.text(pdfSafe(t.wristbandSubtitle), margin + 66, y + 10.8);

  doc.setTextColor(22, 104, 220);
  doc.text(
    pdfSafe(translateAdmissionStatus(admission.admissionStatus)),
    margin + bandW - 6,
    y + 10.8,
    { align: 'right' }
  );

  doc.setDrawColor(214, 228, 255);
  doc.line(margin + 6, y + 16, margin + bandW - 6, y + 16);

  // Patient name & details
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(82, 100, 132);
  doc.text(pdfSafe(t.patientNameCaps), margin + 6, y + 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(11, 27, 54);
  doc.text(pdfSafe(patient.fullName), margin + 6, y + 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(82, 100, 132);
  const wardBedText = `${ward ? `${ward.displayName} (${ward.registerCode})` : t.pending}${
    bed ? ` - ${bed.bedLabel} (${bed.registerTag})` : ''
  }`;
  doc.text(
    pdfSafe(
      `${t.ageSexLabel} ${patient.age} ${t.yrs} (${
        patient.sex === 'FEMALE' ? t.femaleShort : t.maleShort
      })   |   ${t.wardBedLabel} ${wardBedText}`
    ),
    margin + 6,
    y + 38
  );

  doc.setFontSize(8.5);
  doc.text(
    pdfSafe(`${t.admittingShort} ${specialistName}   |   ${t.wardMdShort} ${genDoctorName}`),
    margin + 6,
    y + 44
  );

  // MRN Box on right
  const mrnBoxW = 72;
  const mrnBoxX = margin + bandW - mrnBoxW - 6;
  doc.setFillColor(245, 248, 255);
  doc.setDrawColor(214, 228, 255);
  doc.roundedRect(mrnBoxX, y + 20, mrnBoxW, 25, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(82, 100, 132);
  doc.text(pdfSafe(t.mrnCaps), mrnBoxX + mrnBoxW - 4, y + 26, { align: 'right' });

  doc.setFontSize(13);
  doc.setTextColor(11, 27, 54);
  doc.text(pdfSafe(patient.mrn), mrnBoxX + mrnBoxW - 4, y + 34, {
    align: 'right',
  });

  doc.setFontSize(8.5);
  doc.setTextColor(22, 104, 220);
  doc.text(pdfSafe(`ID: ${admission.admissionId}`), mrnBoxX + mrnBoxW - 4, y + 41, {
    align: 'right',
  });

  // Allergy Banner
  const hasAllergies = patient.allergies.length > 0;
  doc.setFillColor(
    hasAllergies ? 255 : 236,
    hasAllergies ? 241 : 253,
    hasAllergies ? 240 : 243
  );
  doc.setDrawColor(
    hasAllergies ? 255 : 22,
    hasAllergies ? 77 : 163,
    hasAllergies ? 79 : 74
  );
  doc.roundedRect(margin + 6, y + 51, bandW - 12, 11, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(
    hasAllergies ? 185 : 21,
    hasAllergies ? 28 : 128,
    hasAllergies ? 28 : 61
  );
  doc.text(
    pdfSafe(
      `${t.allergiesCaps} ${
        hasAllergies
          ? patient.allergies.join(' - ').toUpperCase()
          : t.noneReportedCaps
      }`
    ),
    margin + 10,
    y + 58
  );

  const fileName = `ClinicCare-Wristband-${patient.mrn}.pdf`;
  doc.save(fileName);
  return fileName;
}

/**
 * Attempts browser native print (`window.print()`), detecting sandboxed iframe blocking
 * via `beforeprint` listener. If the iframe blocks printing, falls back seamlessly to
 * downloading the generated printable PDF and notifies the caller.
 */
export function triggerPrintOrFallback(
  mode: 'WRISTBAND' | 'A4_SUMMARY',
  payload: PdfExportPayload,
  onFallbackDownloaded: () => void
): void {
  let beforePrintFired = false;
  const onBeforePrint = () => {
    beforePrintFired = true;
  };

  window.addEventListener('beforeprint', onBeforePrint, { once: true });

  try {
    window.print();
  } catch {
    beforePrintFired = false;
  }

  window.setTimeout(() => {
    window.removeEventListener('beforeprint', onBeforePrint);
    if (!beforePrintFired) {
      if (mode === 'A4_SUMMARY') {
        downloadA4SummaryPdf(payload);
      } else {
        downloadWristbandPdf(payload);
      }
      onFallbackDownloaded();
    }
  }, 280);
}
