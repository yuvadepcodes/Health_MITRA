export type LanguageCode = 'kn' | 'hi' | 'en';
export type RolePerspective = 'caregiver' | 'doctor' | 'patient';
export type WorkspaceTab = 'overview' | 'vault' | 'voice';
export type DoseSlot = 'morning' | 'afternoon' | 'night';
export type MealTiming = 'before_food' | 'after_food' | 'anytime';
export type DocumentType = 'prescription' | 'lab_report' | 'discharge_summary';

export interface Patient {
  id: string;
  fullName: string;
  age: number;
  gender: string;
  conditionSummary: string;
  preferredLanguage: LanguageCode;
  avatarUrl: string;
  attendingDoctor: string;
  attendingHospital: string;
  doctorAvatarUrl: string;
  caregiverName: string;
  caregiverRelation: string;
  deviceId: string;
  lastDischargeDate: string;
  slotTimes: Record<DoseSlot, string>;
  lidState?: 'open' | 'closed' | null;
  lastSeenAt?: string | null;
  lastEventSlot?: DoseSlot | null;
  lastEventType?: 'opened' | 'closed' | 'heartbeat' | null;
}

export interface FlaggedMarker {
  name: string;
  value: string;
  referenceRange: string;
  status: 'normal' | 'borderline' | 'high';
  simpleMeaningEn: string;
  simpleMeaningLocal: string;
}

export interface PrescriptionSlipRow {
  slNo?: number;
  drug: string;
  quantity?: string;
  morning: string;
  afternoon: string;
  evening: string;
  remarks?: string;
}

export interface VaultDocument {
  id: string;
  patientId: string;
  docType: DocumentType;
  title: string;
  fileName: string;
  recordedDate: string;
  doctorOrLab: string;
  summaryEn: string;
  summaryLocal: string;
  flaggedMarkers: FlaggedMarker[];
  isVerified: boolean;
  previewDataUrl?: string;
  hospitalName?: string;
  registrationNo?: string;
  patientNameOnDoc?: string;
  patientAgeOnDoc?: string;
  prescriptionRows?: PrescriptionSlipRow[];
}

export interface Medication {
  id: string;
  patientId: string;
  documentId: string;
  name: string;
  dosage: string;
  slot: DoseSlot;
  mealTiming: MealTiming;
  durationDays: number;
  purposeSimple: string;
  isActive: boolean;
}

export interface AdherenceLog {
  id: string;
  patientId: string;
  doseDate: string;
  slot: DoseSlot;
  scheduledTime: string;
  takenAt: string | null;
  status: 'pending' | 'taken' | 'missed';
  source: 'esp32_reed' | 'caregiver_manual' | 'simulator' | 'scheduled';
}

export interface CareAlert {
  id: string;
  patientId: string;
  alertType: 'missed_dose' | 'critical_lab' | 'verification_needed';
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface BiomarkerPoint {
  month: string;
  hba1c: number;
  systolicBp: number;
  ldl: number;
}

export interface ClinicalStateSnapshot {
  patients: Patient[];
  documents: VaultDocument[];
  medications: Medication[];
  adherenceLogs: AdherenceLog[];
  alerts: CareAlert[];
  biomarkerTrends: Record<string, BiomarkerPoint[]>;
  weeklyAdherence: Record<string, { day: string; rate: number }[]>;
}

export interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: LanguageCode;
  timestamp: string;
  audioBase64?: string | null;
  audioMimeType?: string | null;
  engine?: string;
}
