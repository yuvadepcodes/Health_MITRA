import type { ClinicalStateSnapshot } from '../src/types';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const SEED_PATIENT_IDS = {
  spandana: '11111111-1111-4111-8111-111111111101',
} as const;

export const LEGACY_REMOVED_PATIENT_IDS = [
  '11111111-1111-4111-8111-111111111102', // Removed Ramesh Kulkarni
] as const;

export function createInitialClinicalState(): ClinicalStateSnapshot {
  const today = todayIso();

  return {
    patients: [
      {
        id: SEED_PATIENT_IDS.spandana,
        fullName: 'SPANDANA N',
        age: 19,
        gender: 'Female',
        conditionSummary: 'Outpatient Care · 3x Daily Baseline Regimen',
        preferredLanguage: 'kn',
        avatarUrl: '/spandana-avatar.svg',
        attendingDoctor: 'Dr. Sharada M., MBBS, DGO, MRCOG',
        attendingHospital: 'Shripad Hegde Kadave Institute of Medical Sciences, Sirsi',
        doctorAvatarUrl: '/src/assets/images/doctor_meera_avatar_1795849523787.jpg',
        caregiverName: 'Kavya N',
        caregiverRelation: 'Sister',
        deviceId: 'pillbox-001',
        lastDischargeDate: '2026-11-11',
        slotTimes: {
          morning: '08:30',
          afternoon: '13:30',
          night: '20:30',
        },
      },
    ],
    documents: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        patientId: SEED_PATIENT_IDS.spandana,
        docType: 'discharge_summary',
        title: 'Initial Outpatient Care Plan (Baseline)',
        fileName: 'tss_sirsi_opd_note.pdf',
        recordedDate: '2026-11-10',
        doctorOrLab: 'Dr. Sharada M. · Shripad Hegde Kadave Institute, Sirsi',
        hospitalName: 'Shripad Hegde Kadave Institute of Medical Sciences, Sirsi',
        registrationNo: 'P20261111031',
        patientNameOnDoc: 'SPANDANA N',
        patientAgeOnDoc: '19Y',
        summaryEn:
          'Baseline 3-times-daily wellness plan prior to uploading your latest clinic prescription photo. Upload the prescription photo to automatically replace these starter tablets with your prescribed medicines.',
        summaryLocal:
          'ಹೊಸ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡುವ ಮೊದಲು ದಿನಕ್ಕೆ 3 ಬಾರಿ ತೆಗೆದುಕೊಳ್ಳುವ ಪ್ರಾಥಮಿಕ ವೇಳಾಪಟ್ಟಿ ಇಲ್ಲಿದೆ. ಹೊಸ ಮಾತ್ರೆಗಳನ್ನು ನವೀಕರಿಸಲು ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
        flaggedMarkers: [],
        isVerified: true,
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        patientId: SEED_PATIENT_IDS.spandana,
        docType: 'lab_report',
        title: 'Complete Blood Count & Iron Screening',
        fileName: 'tss_sirsi_cbc_panel.pdf',
        recordedDate: '2026-11-10',
        doctorOrLab: 'TSS Diagnostics & Pathology, Sirsi',
        hospitalName: 'Shripad Hegde Kadave Institute of Medical Sciences, Sirsi',
        registrationNo: 'P20261111031',
        patientNameOnDoc: 'SPANDANA N',
        patientAgeOnDoc: '19Y',
        summaryEn:
          'Hemoglobin is mildly below normal at 10.1 g/dL and serum ferritin is borderline low at 14.0 ng/mL, indicating mild iron-deficiency anemia. Platelet count and WBC count are normal.',
        summaryLocal:
          'ಹಿಮೋಗ್ಲೋಬಿನ್ 10.1 g/dL ಇದ್ದು ಸ್ವಲ್ಪ ಕಡಿಮೆಯಾಗಿದೆ ಮತ್ತು ಫೆರಿಟಿನ್ ಕೂಡ ಸ್ವಲ್ಪ ಕಡಿಮೆ ಇದೆ. ಪ್ಲೇಟ್‌ಲೆಟ್ ಮತ್ತು ಬಿಳಿ ರಕ್ತ ಕಣಗಳ ಪ್ರಮಾಣ ಸಹಜವಾಗಿದೆ.',
        flaggedMarkers: [
          {
            name: 'Hemoglobin (Hb)',
            value: '10.1 g/dL',
            referenceRange: '12.0 - 15.5 g/dL',
            status: 'borderline',
            simpleMeaningEn: 'Mildly low hemoglobin; regular iron supplementation helps restore levels.',
            simpleMeaningLocal: 'ಹಿಮೋಗ್ಲೋಬಿನ್ ಸ್ವಲ್ಪ ಕಡಿಮೆಯಿದೆ; ನಿಯಮಿತ ಕಬ್ಬಿಣಾಂಶದ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳುವುದರಿಂದ ಸುಧಾರಿಸುತ್ತದೆ.',
          },
          {
            name: 'Serum Ferritin',
            value: '14.0 ng/mL',
            referenceRange: '15.0 - 150.0 ng/mL',
            status: 'borderline',
            simpleMeaningEn: 'Iron stores are slightly low; take prescribed evening iron tablet consistently.',
            simpleMeaningLocal: 'ದೇಹದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶದ ಸಂಗ್ರಹ ಸ್ವಲ್ಪ ಕಡಿಮೆಯಿದೆ; ರಾತ್ರಿ ನಿಯಮಿತವಾಗಿ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
          },
          {
            name: 'Platelet Count',
            value: '2.45 Lakh/cumm',
            referenceRange: '1.50 - 4.10 Lakh/cumm',
            status: 'normal',
            simpleMeaningEn: 'Platelet count is completely within the healthy normal range.',
            simpleMeaningLocal: 'ಪ್ಲೇಟ್‌ಲೆಟ್ ಪ್ರಮಾಣ ಸಂಪೂರ್ಣವಾಗಿ ಸಹಜವಾಗಿದೆ.',
          },
        ],
        isVerified: true,
      },
    ],
    medications: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: '22222222-2222-4222-8222-222222222201',
        name: 'Tab. Folic Acid 5 mg',
        dosage: '1 tablet',
        slot: 'morning',
        mealTiming: 'after_food',
        durationDays: 30,
        purposeSimple: 'Morning nutritional & blood support',
        isActive: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333302',
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: '22222222-2222-4222-8222-222222222201',
        name: 'Tab. Vitamin B-Complex',
        dosage: '1 tablet',
        slot: 'afternoon',
        mealTiming: 'after_food',
        durationDays: 30,
        purposeSimple: 'Afternoon energy & metabolic support',
        isActive: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333303',
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: '22222222-2222-4222-8222-222222222201',
        name: 'Tab. Calcium + Vitamin D3',
        dosage: '1 tablet',
        slot: 'night',
        mealTiming: 'after_food',
        durationDays: 30,
        purposeSimple: 'Night bone & mineral support',
        isActive: true,
      },
    ],
    adherenceLogs: [
      {
        id: '44444444-4444-4444-8444-444444444401',
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: 'morning',
        scheduledTime: '08:30',
        takenAt: null,
        status: 'pending',
        source: 'scheduled',
      },
      {
        id: '44444444-4444-4444-8444-444444444402',
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: 'afternoon',
        scheduledTime: '13:30',
        takenAt: null,
        status: 'pending',
        source: 'scheduled',
      },
      {
        id: '44444444-4444-4444-8444-444444444403',
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: 'night',
        scheduledTime: '20:30',
        takenAt: null,
        status: 'pending',
        source: 'scheduled',
      },
    ],
    alerts: [
      {
        id: '55555555-5555-4555-8555-555555555501',
        patientId: SEED_PATIENT_IDS.spandana,
        alertType: 'critical_lab',
        title: 'Hemoglobin Below Target (10.1 g/dL)',
        message: 'Baseline CBC recorded mild iron deficiency. Upload your clinic prescription photo to update today’s medicines.',
        createdAt: '2026-11-11T10:30:00+05:30',
        isRead: false,
      },
    ],
    biomarkerTrends: {
      [SEED_PATIENT_IDS.spandana]: [
        { month: 'Aug', hba1c: 9.4, systolicBp: 112, ldl: 82 },
        { month: 'Sep', hba1c: 9.7, systolicBp: 114, ldl: 84 },
        { month: 'Oct', hba1c: 9.9, systolicBp: 114, ldl: 85 },
        { month: 'Nov', hba1c: 10.1, systolicBp: 116, ldl: 86 },
      ],
    },
    weeklyAdherence: {
      [SEED_PATIENT_IDS.spandana]: [
        { day: 'Mon', rate: 100 },
        { day: 'Tue', rate: 100 },
        { day: 'Wed', rate: 100 },
        { day: 'Thu', rate: 100 },
        { day: 'Fri', rate: 100 },
        { day: 'Sat', rate: 100 },
        { day: 'Sun', rate: 100 },
      ],
    },
  };
}
