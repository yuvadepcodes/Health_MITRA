import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  FileWarning,
  Mic,
  Volume2,
} from 'lucide-react';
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
import { PATIENT_COPY } from '../utils/localization';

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
  onOpenVaultDoc: (docId: string) => void;
}

const SLOT_ORDER: DoseSlot[] = ['morning', 'afternoon', 'night'];

const SLOT_LABELS: Record<DoseSlot, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  night: 'Night',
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
  onOpenVaultDoc,
}: OverviewViewProps) {
  const activeMeds = medications.filter((m) => m.patientId === patient.id && m.isActive);
  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const unverifiedDocs = patientDocs.filter((d) => !d.isVerified);
  const openAlerts = alerts.filter((a) => a.patientId === patient.id && !a.isRead);

  const today = new Date().toISOString().slice(0, 10);
  const todayLogs = adherenceLogs.filter((l) => l.patientId === patient.id && l.doseDate === today);

  const takenCount = todayLogs.filter((l) => l.status === 'taken').length;
  const totalToday = todayLogs.length;
  const avg7Day =
    weeklyAdherence.length > 0
      ? Math.round(weeklyAdherence.reduce((acc, d) => acc + d.rate, 0) / weeklyAdherence.length)
      : 0;
  const flaggedCount = patientDocs.reduce(
    (sum, doc) => sum + doc.flaggedMarkers.filter((m) => m.status !== 'normal').length,
    0
  );

  // =========================================================================
  // PATIENT PERSPECTIVE (Senior-friendly, large typography, native language)
  // =========================================================================
  if (role === 'patient') {
    const copy = PATIENT_COPY[patient.preferredLanguage];

    return (
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Serene Senior Greeting Banner */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src={patient.avatarUrl}
                alt={patient.fullName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full object-cover bg-slate-200"
              />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                  {copy.greeting}, {patient.fullName}
                </h2>
                <p className="mt-1 text-base text-slate-600">{copy.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('voice')}
              className="inline-flex items-center justify-center gap-3 rounded-xl bg-teal-700 px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              <Mic className="h-5 w-5" />
              <span>{copy.askButton}</span>
            </button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
            <Volume2 className="h-4 w-4 text-teal-700 shrink-0" />
            <span>{copy.askHint}</span>
          </p>
        </section>

        {/* Large Visual Medication Slots */}
        <section className="space-y-4">
          <h3 className="font-display text-xl font-semibold text-slate-900">
            {copy.todaysMedicines}
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SLOT_ORDER.map((slot) => {
              const slotMeds = activeMeds.filter((m) => m.slot === slot);
              const log = todayLogs.find((l) => l.slot === slot);
              const status = log?.status ?? 'pending';

              return (
                <div
                  key={slot}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div>
                    <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                      <span className="font-display text-lg font-bold text-slate-900">
                        {copy.slots[slot]}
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
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                          <Clock className="h-5 w-5 shrink-0" />
                          <span>{copy.pending}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // DOCTOR PERSPECTIVE (30-Second Clinical Snapshot, Trends, Regimen Table)
  // =========================================================================
  if (role === 'doctor') {
    const maxBp = 165;
    const minBp = 110;
    const maxA1c = 9.0;
    const minA1c = 6.0;

    return (
      <div className="space-y-6">
        {/* Clinical Header + Attending Physician Context */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img
              src={patient.avatarUrl}
              alt={patient.fullName}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover bg-slate-200"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {patient.fullName}
              </h2>
              <p className="text-xs text-slate-500">
                {patient.age}y {patient.gender} <span aria-hidden="true">·</span>{' '}
                {patient.conditionSummary} <span aria-hidden="true">·</span> Discharged{' '}
                <span className="font-mono tabular-nums">{patient.lastDischargeDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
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
        </section>

        {/* Single-Elevation 4-Cell Clinical KPI Strip */}
        <section className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">7-Day Pillbox Adherence</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {avg7Day}%
            </p>
            <p className="mt-1 text-xs text-emerald-700">Verified via reed switch</p>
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
            <p className="mt-1 text-xs text-amber-700">Requires monitoring</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Vault Records</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {patientDocs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Chronological history</p>
          </div>
        </section>

        {/* Biomarker Trajectory + Weekly Adherence Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Biomarker SVG Trend */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  4-Month Clinical Trajectory
                </h3>
                <p className="text-xs text-slate-500">
                  HbA1c (%) and Systolic BP (mmHg) from Health Vault reports
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-teal-700" />
                  HbA1c (%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-slate-400" />
                  Systolic BP
                </span>
              </div>
            </div>

            <div className="mt-5">
              <svg viewBox="0 0 560 190" className="h-48 w-full overflow-visible" role="img" aria-label="Biomarker trend chart">
                {[0, 1, 2, 3].map((row) => {
                  const y = 20 + row * 45;
                  return (
                    <line
                      key={row}
                      x1="32"
                      y1={y}
                      x2="536"
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {biomarkerTrends.length > 1 && (
                  <>
                    {/* Systolic BP line */}
                    <polyline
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
                    {/* HbA1c line */}
                    <polyline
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

                      return (
                        <g key={pt.month}>
                          <circle cx={x} cy={yBp} r="4" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
                          <text
                            x={x}
                            y={yBp - 10}
                            textAnchor="middle"
                            className="fill-slate-500 font-mono text-[10px]"
                          >
                            {pt.systolicBp}
                          </text>

                          <circle cx={x} cy={yA1c} r="4.5" fill="#0f766e" stroke="#ffffff" strokeWidth="1.5" />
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

          {/* 7-Day Hardware Adherence Bars */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              7-Day Smart Pillbox Adherence
            </h3>
            <p className="text-xs text-slate-500">
              Daily verified compartment openings ({patient.deviceId})
            </p>

            <div className="mt-6 grid grid-cols-7 items-end gap-2.5 h-40 pt-4">
              {weeklyAdherence.map((d) => {
                const isLow = d.rate < 80;
                return (
                  <div key={d.day} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {d.rate}%
                    </span>
                    <div className="flex h-24 w-full items-end rounded-md bg-slate-100 p-0.5">
                      <div
                        className={`w-full rounded-sm transition-all ${
                          isLow ? 'bg-amber-500' : 'bg-teal-700'
                        }`}
                        style={{ height: `${Math.max(12, d.rate)}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* High-Density Active Medication Regimen Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Active Medication Regimen
              </h3>
              <p className="text-xs text-slate-500">
                Verified clinical schedule synced to {patient.deviceId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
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
                  <tr key={med.id} className="hover:bg-slate-50/80">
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
  // CAREGIVER PERSPECTIVE (Default Operations Console)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Unverified Upload Banner if any draft needs HITL approval */}
      {unverifiedDocs.length > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {unverifiedDocs.length} extracted record awaiting caregiver confirmation
              </p>
              <p className="text-xs text-slate-600">
                Review AI-parsed dosages before syncing schedules to {patient.deviceId}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenVaultDoc(unverifiedDocs[0].id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>Review & Confirm</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Cell Flat KPI Summary Strip */}
      <section className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Today's Doses Verified</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {takenCount} / {totalToday}
          </p>
          <p className="mt-1 text-xs text-slate-500">Via {patient.deviceId} reed sensors</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">7-Day Adherence</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {avg7Day}%
          </p>
          <p className="mt-1 text-xs text-emerald-700">On track post-discharge</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Medications</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {activeMeds.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Caregiver {patient.caregiverName}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Open Care Alerts</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {openAlerts.length}
          </p>
          <p className={`mt-1 text-xs ${openAlerts.length > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
            {openAlerts.length > 0 ? 'Attention needed' : 'All alerts resolved'}
          </p>
        </div>
      </section>

      {/* Main 2-Column Operations Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Today's Real-Time Pillbox Schedule */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Today's Closed-Loop Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Live compartment status for {patient.fullName} <span aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums">{today}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('pillbox')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>Hardware Console</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {SLOT_ORDER.map((slot) => {
              const slotMeds = activeMeds.filter((m) => m.slot === slot);
              const log = todayLogs.find((l) => l.slot === slot);
              const status = log?.status ?? 'pending';

              return (
                <div key={slot} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {SLOT_LABELS[slot]} Compartment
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
                            Taken at <span className="font-mono tabular-nums">{formatTime(log?.takenAt ?? null)}</span>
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
                          Log Lid Open
                        </button>
                      )}
                    </div>
                  </div>

                  {slotMeds.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No medicines assigned to this slot.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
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

        {/* Right: Care Alerts + Smart Pillbox Visual Card */}
        <div className="space-y-6 lg:col-span-5">
          {/* Care Alerts Feed */}
          <section className="rounded-xl border border-slate-200 bg-white">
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
                <p className="mt-2 text-sm font-medium text-slate-900">All clear right now</p>
                <p className="mt-1 text-xs text-slate-500">
                  No missed doses or unreviewed records for {patient.fullName}.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {openAlerts.map((alert) => (
                  <div key={alert.id} className="p-4">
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
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Hardware Snapshot Card */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
              <img
                src="/src/assets/images/smart_pillbox_hardware_1795849523470.jpg"
                alt="Health Mithra 3-compartment smart IoT pillbox"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  ESP32 Smart Pillbox
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {patient.deviceId}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Magnetic reed switches detect physical lid openings per compartment and sync directly
                to the care timeline.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateTab('pillbox')}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Open Hardware Telemetry
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('voice')}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Test Voice Agent
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
