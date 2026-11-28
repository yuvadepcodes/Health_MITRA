import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  FileText,
  FileWarning,
  Loader2,
  Mic,
  Moon,
  Printer,
  SlidersHorizontal,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  AdherenceLog,
  BiomarkerPoint,
  CareAlert,
  DoseSlot,
  Medication,
  Patient,
  RolePerspective,
  VaultDocument,
  WorkspaceTab,
} from '../types';
import { parseApiJson } from '../utils/api';
import { LANG_FULL_NAMES, PATIENT_COPY } from '../utils/localization';

interface OverviewViewProps {
  patient: Patient;
  role: RolePerspective;
  documents: VaultDocument[];
  medications: Medication[];
  adherenceLogs: AdherenceLog[];
  alerts: CareAlert[];
  biomarkerTrends: BiomarkerPoint[];
  weeklyAdherence: { day: string; rate: number }[];
  onNavigateTab: (tab: WorkspaceTab) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onSimulateLidOpen: (slot: DoseSlot) => void;
  onUpdateSlotTimes: (times: Record<DoseSlot, string>) => Promise<void>;
  onOpenVaultDoc: (docId: string) => void;
  onOpenUpload: () => void;
  recentRxUpdate?: {
    docId: string;
    title: string;
    doctorOrLab: string;
    hospitalName?: string;
    meds: Medication[];
  } | null;
  onDismissRxUpdate?: () => void;
  onResetDemo?: () => void;
}

const SLOT_ORDER: DoseSlot[] = ['morning', 'afternoon', 'night'];

const SLOT_LABELS: Record<DoseSlot, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  night: 'Night',
};

const SLOT_ICONS: Record<DoseSlot, typeof Sun> = {
  morning: Sun,
  afternoon: Coffee,
  night: Moon,
};

const MEAL_LABELS: Record<string, string> = {
  before_food: 'Before food',
  after_food: 'After food',
  anytime: 'Any time',
};

function formatTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function OverviewView({
  patient,
  role,
  documents,
  medications,
  adherenceLogs,
  alerts,
  biomarkerTrends,
  weeklyAdherence,
  onNavigateTab,
  onAcknowledgeAlert,
  onSimulateLidOpen,
  onUpdateSlotTimes,
  onOpenVaultDoc,
  onOpenUpload,
  recentRxUpdate,
  onDismissRxUpdate,
  onResetDemo,
}: OverviewViewProps) {
  const [editingTimes, setEditingTimes] = useState(false);
  const [draftTimes, setDraftTimes] = useState(patient.slotTimes);
  const [savingTimes, setSavingTimes] = useState(false);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [speakingSchedule, setSpeakingSchedule] = useState(false);

  const activeMeds = medications.filter((m) => m.patientId === patient.id && m.isActive);
  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const latestPrescriptionDoc =
    patientDocs.find((d) => d.docType === 'prescription') ?? patientDocs[0] ?? null;
  const unverifiedDocs = patientDocs.filter((d) => !d.isVerified);
  const openAlerts = alerts.filter((a) => a.patientId === patient.id && !a.isRead);

  const today = new Date().toISOString().slice(0, 10);
  const todayLogs = adherenceLogs.filter((l) => l.patientId === patient.id && l.doseDate === today);

  const takenCount = todayLogs.filter((l) => l.status === 'taken').length;
  const totalToday = Math.max(1, todayLogs.length);
  const todayRatio = Math.min(1, takenCount / totalToday);
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const avg7Day =
    weeklyAdherence.length > 0
      ? Math.round(weeklyAdherence.reduce((acc, d) => acc + d.rate, 0) / weeklyAdherence.length)
      : 0;
  const flaggedCount = patientDocs.reduce(
    (sum, doc) => sum + doc.flaggedMarkers.filter((m) => m.status !== 'normal').length,
    0
  );

  // Next pending slot for the Care Focus Spotlight
  const nextPendingSlot = SLOT_ORDER.find((slot) => {
    const hasMeds = activeMeds.some((m) => m.slot === slot);
    const log = todayLogs.find((l) => l.slot === slot);
    return hasMeds && log?.status !== 'taken';
  });

  const handleSaveSlotTimes = async () => {
    setSavingTimes(true);
    try {
      await onUpdateSlotTimes(draftTimes);
      setEditingTimes(false);
    } finally {
      setSavingTimes(false);
    }
  };

  const handleSpeakTodaySchedule = async () => {
    setSpeakingSchedule(true);
    const copy = PATIENT_COPY[patient.preferredLanguage];
    const parts = SLOT_ORDER.map((slot) => {
      const meds = activeMeds.filter((m) => m.slot === slot);
      if (!meds.length) return null;
      const list = meds.map((m) => `${m.name} (${copy.meal[m.mealTiming]})`).join(', ');
      return `${copy.slots[slot]} ${patient.slotTimes[slot]}: ${list}`;
    }).filter(Boolean);

    const speechText = `${copy.greeting} ${patient.fullName}. ${parts.join('. ')}`;

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: speechText, language: patient.preferredLanguage }),
      });
      const data = await parseApiJson<{ audioBase64?: string; audioMimeType?: string }>(res);
      if (res.ok && data.audioBase64) {
        const audio = new Audio(`data:${data.audioMimeType};base64,${data.audioBase64}`);
        audio.onended = () => setSpeakingSchedule(false);
        audio.onerror = () => setSpeakingSchedule(false);
        await audio.play();
        return;
      }
    } catch {
      // Fallback gracefully
    }
    setSpeakingSchedule(false);
  };

  // =========================================================================
  // PATIENT PERSPECTIVE (Warm, Large Typography, Audio-First)
  // =========================================================================
  if (role === 'patient') {
    const copy = PATIENT_COPY[patient.preferredLanguage];

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="surface-card rounded-2xl p-6 sm:p-8"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src={patient.avatarUrl}
                alt={patient.fullName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full object-cover bg-slate-200 ring-2 ring-teal-700/15"
              />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                  {copy.greeting}, {patient.fullName}
                </h2>
                <p className="mt-1 text-base text-slate-600">{copy.subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={speakingSchedule}
                onClick={handleSpeakTodaySchedule}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-700 hover:text-teal-800 disabled:opacity-60 whitespace-nowrap"
              >
                {speakingSchedule ? (
                  <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                ) : (
                  <Volume2 className="h-4 w-4 text-teal-700" />
                )}
                <span>{copy.listenDayButton}</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => onNavigateTab('voice')}
                className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 whitespace-nowrap"
              >
                <Mic className="h-4 w-4" />
                <span>{copy.askButton}</span>
              </motion.button>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-500">{copy.askHint}</p>
        </motion.section>

        <section className="space-y-4">
          <h3 className="font-display text-xl font-bold text-slate-900">
            {copy.todaysMedicines}
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SLOT_ORDER.map((slot, index) => {
              const slotMeds = activeMeds.filter((m) => m.slot === slot);
              const log = todayLogs.find((l) => l.slot === slot);
              const status = log?.status ?? 'pending';
              const SlotIcon = SLOT_ICONS[slot];

              return (
                <motion.div
                  key={slot}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="surface-card flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                      <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                        <SlotIcon className="h-5 w-5 text-teal-700" />
                        <span>{copy.slots[slot]}</span>
                      </span>
                      <span className="font-mono text-sm font-medium text-slate-500 tabular-nums">
                        {patient.slotTimes[slot]}
                      </span>
                    </div>

                    {slotMeds.length === 0 ? (
                      <p className="py-6 text-sm text-slate-500">{copy.nothingScheduled}</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 py-2">
                        {slotMeds.map((med) => (
                          <li key={med.id} className="py-3">
                            <div className="text-base font-semibold text-slate-900">{med.name}</div>
                            <div className="mt-0.5 text-sm text-slate-600">
                              {med.dosage} <span aria-hidden="true">·</span>{' '}
                              {copy.meal[med.mealTiming]}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {slotMeds.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      {status === 'taken' ? (
                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          <CheckCircle2 className="h-5 w-5 shrink-0" />
                          <span>{copy.taken}</span>
                        </div>
                      ) : status === 'missed' ? (
                        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                          <AlertTriangle className="h-5 w-5 shrink-0" />
                          <span>{copy.missed}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                            <Clock className="h-5 w-5 shrink-0" />
                            <span>{copy.pending}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onSimulateLidOpen(slot)}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                          >
                            Mark Taken
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // DOCTOR PERSPECTIVE (Clinical Snapshot, Animated Trends, Print Brief)
  // =========================================================================
  if (role === 'doctor') {
    const maxBp = 165;
    const minBp = 110;
    const maxA1c = 9.0;
    const minA1c = 6.0;
    const hoveredPt = hoveredMonthIdx !== null ? biomarkerTrends[hoveredMonthIdx] : null;

    return (
      <div className="space-y-6">
        <section className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img
              src={patient.avatarUrl}
              alt={patient.fullName}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover bg-slate-200"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">{patient.fullName}</h2>
              <p className="text-xs text-slate-500">
                {patient.age}y {patient.gender} <span aria-hidden="true">·</span>{' '}
                {patient.conditionSummary} <span aria-hidden="true">·</span> Discharged{' '}
                <span className="font-mono tabular-nums">{patient.lastDischargeDate}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
            <div className="flex items-center gap-3">
              <img
                src={patient.doctorAvatarUrl}
                alt={patient.attendingDoctor}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover bg-slate-200"
              />
              <div className="text-xs">
                <div className="font-semibold text-slate-900">{patient.attendingDoctor}</div>
                <div className="text-slate-500">{patient.attendingHospital}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Brief</span>
            </button>
          </div>
        </section>

        {/* Single-Elevation 4-Cell KPI Strip */}
        <section className="surface-card grid grid-cols-2 divide-y divide-slate-200 rounded-2xl lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">7-Day Adherence</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {avg7Day}%
            </p>
            <p className="mt-1 text-xs text-emerald-700">Confirmed daily doses</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Active Regimen</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {activeMeds.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Across 3 daily slots</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Flagged Lab Markers</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {flaggedCount}
            </p>
            <p className="mt-1 text-xs text-amber-700">Above/below reference</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Health Vault Records</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {patientDocs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Chronological history</p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Animated Biomarker Trajectory */}
          <section className="surface-card rounded-2xl p-5 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Clinical Biomarker Trajectory
                </h3>
                <p className="text-xs text-slate-500">
                  {hoveredPt
                    ? `${hoveredPt.month}: Hb ${hoveredPt.hba1c} g/dL · BP ${hoveredPt.systolicBp} mmHg`
                    : 'Hover data points to inspect monthly Hemoglobin & BP'}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-teal-700" />
                  Hemoglobin (g/dL)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-slate-400" />
                  Systolic BP
                </span>
              </div>
            </div>

            <div className="mt-5">
              <svg
                viewBox="0 0 560 190"
                className="h-48 w-full overflow-visible"
                role="img"
                aria-label="Biomarker trend chart"
              >
                {[0, 1, 2, 3].map((row) => (
                  <line
                    key={row}
                    x1="32"
                    y1={20 + row * 45}
                    x2="536"
                    y2={20 + row * 45}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                ))}

                {biomarkerTrends.length > 1 && (
                  <>
                    <motion.polyline
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="2"
                      points={biomarkerTrends
                        .map((pt, i) => {
                          const x = 56 + i * (456 / (biomarkerTrends.length - 1));
                          const y = 155 - ((pt.systolicBp - minBp) / (maxBp - minBp)) * 130;
                          return `${x},${Math.max(18, Math.min(155, y))}`;
                        })
                        .join(' ')}
                    />
                    <motion.polyline
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="2.5"
                      points={biomarkerTrends
                        .map((pt, i) => {
                          const x = 56 + i * (456 / (biomarkerTrends.length - 1));
                          const y = 155 - ((pt.hba1c - minA1c) / (maxA1c - minA1c)) * 130;
                          return `${x},${Math.max(18, Math.min(155, y))}`;
                        })
                        .join(' ')}
                    />

                    {biomarkerTrends.map((pt, i) => {
                      const x = 56 + i * (456 / (biomarkerTrends.length - 1));
                      const yA1c = Math.max(
                        18,
                        Math.min(155, 155 - ((pt.hba1c - minA1c) / (maxA1c - minA1c)) * 130)
                      );
                      const yBp = Math.max(
                        18,
                        Math.min(155, 155 - ((pt.systolicBp - minBp) / (maxBp - minBp)) * 130)
                      );
                      const isHovered = hoveredMonthIdx === i;

                      return (
                        <g
                          key={pt.month}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredMonthIdx(i)}
                          onMouseLeave={() => setHoveredMonthIdx(null)}
                        >
                          <rect x={x - 32} y={10} width={64} height={175} fill="transparent" />
                          <circle
                            cx={x}
                            cy={yBp}
                            r={isHovered ? 5.5 : 4}
                            fill="#ffffff"
                            stroke="#64748b"
                            strokeWidth="2"
                          />
                          <text
                            x={x}
                            y={yBp - 10}
                            textAnchor="middle"
                            className="fill-slate-500 font-mono text-[10px]"
                          >
                            {pt.systolicBp}
                          </text>

                          <circle
                            cx={x}
                            cy={yA1c}
                            r={isHovered ? 6 : 4.5}
                            fill="#0f766e"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            x={x}
                            y={yA1c + 16}
                            textAnchor="middle"
                            className="fill-teal-800 font-mono text-[11px] font-semibold"
                          >
                            {pt.hba1c}%
                          </text>
                          <text
                            x={x}
                            y="182"
                            textAnchor="middle"
                            className="fill-slate-500 text-[11px] font-medium"
                          >
                            {pt.month}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            </div>
          </section>

          {/* Animated 7-Day Adherence Chart */}
          <section className="surface-card rounded-2xl p-5 lg:col-span-5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              7-Day Medication Adherence
            </h3>
            <p className="text-xs text-slate-500">
              Daily confirmed medication completions
            </p>

            <div className="mt-6 grid h-40 grid-cols-7 items-end gap-2.5 pt-4">
              {weeklyAdherence.map((d, i) => {
                const isLow = d.rate < 80;
                return (
                  <div key={d.day} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {d.rate}%
                    </span>
                    <div className="flex h-24 w-full items-end overflow-hidden rounded-md bg-slate-100 p-0.5">
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.45, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          height: `${Math.max(12, d.rate)}%`,
                          transformOrigin: 'bottom',
                        }}
                        className={`w-full rounded-sm ${isLow ? 'bg-amber-500' : 'bg-teal-700'}`}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Regimen Table */}
        <section className="surface-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Active Medication Regimen
              </h3>
              <p className="text-xs text-slate-500">
                Verified clinical prescription schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              <span>Inspect Source Records</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Medication</th>
                  <th className="px-4 py-2.5">Dosage</th>
                  <th className="px-4 py-2.5">Slot</th>
                  <th className="px-4 py-2.5">Meal Timing</th>
                  <th className="px-4 py-2.5 text-right">Duration</th>
                  <th className="px-5 py-2.5">Indication</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeMeds.map((med) => (
                  <tr key={med.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {med.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {med.dosage}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {SLOT_LABELS[med.slot]}{' '}
                      <span className="font-mono text-slate-400 tabular-nums">
                        ({patient.slotTimes[med.slot]})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {MEAL_LABELS[med.mealTiming]}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {med.durationDays}d
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{med.purposeSimple}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // CAREGIVER PERSPECTIVE (Focal Adherence Ring + Quick Actions + Schedule)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Prescription Updated Banner — Immediate Current Tablets Details */}
      <AnimatePresence>
        {recentRxUpdate && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-2xl border border-emerald-300 bg-emerald-50/85 p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Prescription Updated — Current Tablets Active
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {recentRxUpdate.title}
                    {recentRxUpdate.hospitalName ? ` · ${recentRxUpdate.hospitalName}` : ''}
                    {recentRxUpdate.doctorOrLab ? ` · ${recentRxUpdate.doctorOrLab}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenVaultDoc(recentRxUpdate.docId)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <span>Inspect Clinic Slip</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                {onDismissRxUpdate && (
                  <button
                    type="button"
                    onClick={onDismissRxUpdate}
                    aria-label="Dismiss update confirmation"
                    className="rounded-lg p-1 text-slate-400 hover:bg-emerald-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {recentRxUpdate.meds.map((med) => (
                <div
                  key={med.id}
                  className="rounded-xl border border-emerald-200/90 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-slate-900">{med.name}</span>
                    <span className="font-mono font-semibold text-teal-800 capitalize whitespace-nowrap">
                      {SLOT_LABELS[med.slot]}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-slate-500">
                    <span className="font-mono tabular-nums">{med.dosage}</span>
                    <span>
                      {MEAL_LABELS[med.mealTiming]} · {patient.slotTimes[med.slot]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Unverified Draft Alert */}
      <AnimatePresence>
        {unverifiedDocs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {unverifiedDocs.length} extracted prescription awaiting caregiver confirmation
                </p>
                <p className="text-xs text-slate-600">
                  Review extracted dosages and times before updating {patient.fullName}’s live
                  schedule.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenVaultDoc(unverifiedDocs[0].id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <span>Review & Confirm</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Focal Care Hero: Animated Adherence Ring + Next Dose Action + Quick Tasks */}
      <section className="surface-card rounded-2xl p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="flex items-center gap-5 lg:col-span-6">
            {/* Animated SVG Progress Ring */}
            <div className="relative flex h-22 w-22 shrink-0 items-center justify-center">
              <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                <circle
                  cx="42"
                  cy="42"
                  r={ringRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="7"
                />
                <motion.circle
                  cx="42"
                  cy="42"
                  r={ringRadius}
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={{ strokeDashoffset: ringCircumference }}
                  animate={{ strokeDashoffset: ringCircumference * (1 - todayRatio) }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {takenCount}/{todayLogs.length}
                </span>
                <span className="text-[10px] font-medium text-slate-500">Today</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                {patient.fullName} <span aria-hidden="true">·</span> Caregiver{' '}
                {patient.caregiverName}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                {nextPendingSlot
                  ? `Next Dose: ${SLOT_LABELS[nextPendingSlot]} (${patient.slotTimes[nextPendingSlot]})`
                  : 'All Scheduled Doses Completed Today'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {nextPendingSlot
                  ? activeMeds
                      .filter((m) => m.slot === nextPendingSlot)
                      .map((m) => m.name)
                      .join(', ')
                  : `7-day adherence rate is ${avg7Day}% in ${LANG_FULL_NAMES[patient.preferredLanguage]} household mode.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:col-span-6 lg:justify-end">
            {nextPendingSlot && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => onSimulateLidOpen(nextPendingSlot)}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-800 whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Mark {SLOT_LABELS[nextPendingSlot]} Taken</span>
              </motion.button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('voice')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Mic className="h-3.5 w-3.5 text-teal-700" />
              <span>Voice Assistant</span>
            </button>
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <span>Parse New Rx</span>
            </button>
            {onResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap"
              >
                <span>Reset Demo (0/3)</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-Column Care Operations Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Today's Schedule + Inline Reminder Time Editor */}
        <section className="surface-card rounded-2xl lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Today's Care Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Active daily medication slots <span aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums">{today}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftTimes(patient.slotTimes);
                setEditingTimes((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{editingTimes ? 'Close Editor' : 'Adjust Times'}</span>
            </button>
          </div>

          <AnimatePresence>
            {editingTimes && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="border-b border-slate-200 bg-slate-50 px-5 py-4"
              >
                <div className="grid grid-cols-3 gap-3">
                  {SLOT_ORDER.map((slot) => (
                    <label key={slot} className="block text-xs">
                      <span className="font-medium text-slate-600">{SLOT_LABELS[slot]}</span>
                      <input
                        type="time"
                        value={draftTimes[slot]}
                        onChange={(e) =>
                          setDraftTimes((prev) => ({ ...prev, [slot]: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                      />
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={savingTimes}
                    onClick={handleSaveSlotTimes}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingTimes ? 'Saving...' : 'Save Reminder Times'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="divide-y divide-slate-200">
            {SLOT_ORDER.map((slot) => {
              const slotMeds = activeMeds.filter((m) => m.slot === slot);
              const log = todayLogs.find((l) => l.slot === slot);
              const status = log?.status ?? 'pending';
              const SlotIcon = SLOT_ICONS[slot];

              return (
                <div key={slot} className="p-5 transition-colors hover:bg-slate-50/50">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <SlotIcon className="h-4 w-4 text-teal-700" />
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {SLOT_LABELS[slot]} Dose
                      </h3>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {patient.slotTimes[slot]}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {status === 'taken' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            Taken at{' '}
                            <span className="font-mono tabular-nums">
                              {formatTime(log?.takenAt ?? null)}
                            </span>
                          </span>
                        </span>
                      ) : status === 'missed' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <AlertTriangle className="h-4 w-4" />
                          <span>Missed Window</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-4 w-4" />
                          <span>Pending</span>
                        </span>
                      )}

                      {slotMeds.length > 0 && status !== 'taken' && (
                        <button
                          type="button"
                          onClick={() => onSimulateLidOpen(slot)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-700 hover:text-teal-800 whitespace-nowrap"
                        >
                          Mark Taken
                        </button>
                      )}
                    </div>
                  </div>

                  {slotMeds.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No medicines assigned to this slot.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 pl-6">
                      {slotMeds.map((med) => (
                        <li
                          key={med.id}
                          className="flex items-baseline justify-between gap-4 text-sm"
                        >
                          <div>
                            <span className="font-medium text-slate-900">{med.name}</span>
                            <span className="ml-2 text-xs text-slate-500">
                              {MEAL_LABELS[med.mealTiming]}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {med.dosage}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Alerts + Hardware Card */}
        <div className="space-y-6 lg:col-span-5">
          <section className="surface-card rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Caregiver Alerts
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {openAlerts.length} open
              </span>
            </div>

            {openAlerts.length === 0 ? (
              <div className="p-6 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-700" />
                <p className="mt-2 text-sm font-medium text-slate-900">All alerts resolved</p>
                <p className="mt-1 text-xs text-slate-500">
                  No missed doses or pending verifications for {patient.fullName}.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                <AnimatePresence>
                  {openAlerts.map((alert) => (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{alert.title}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {alert.message}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAcknowledgeAlert(alert.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          Dismiss
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>

          <section className="surface-card overflow-hidden rounded-2xl">
            {latestPrescriptionDoc?.previewDataUrl ? (
              <>
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-200 bg-slate-50">
                  <img
                    src={latestPrescriptionDoc.previewDataUrl}
                    alt={latestPrescriptionDoc.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      {latestPrescriptionDoc.title}
                    </h3>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {latestPrescriptionDoc.recordedDate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {latestPrescriptionDoc.doctorOrLab}
                    {latestPrescriptionDoc.registrationNo
                      ? ` · ID ${latestPrescriptionDoc.registrationNo}`
                      : ''}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenVaultDoc(latestPrescriptionDoc.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Inspect Clinic Slip</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenUpload}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload New Rx</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Clinic Prescription Upload
                  </h3>
                  <span className="font-mono text-xs text-slate-500">Demo Ready</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Upload a real handwritten or printed clinic prescription photo to automatically
                  digitize medicines, timings, and doctor details for {patient.fullName}.
                </p>
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Real Prescription</span>
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
