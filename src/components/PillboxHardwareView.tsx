import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Clock, Copy, Cpu, Radio } from 'lucide-react';
import { motion } from 'motion/react';
import type { AdherenceLog, DoseSlot, Medication, Patient } from '../types';

interface PillboxHardwareViewProps {
  patient: Patient;
  medications: Medication[];
  adherenceLogs: AdherenceLog[];
  onSimulateLidOpen: (slot: DoseSlot) => Promise<void>;
  onSimulateMissed: (slot: DoseSlot) => Promise<void>;
}

const SLOTS: { id: DoseSlot; label: string; gpio: string }[] = [
  { id: 'morning', label: 'Morning', gpio: 'GPIO 13' },
  { id: 'afternoon', label: 'Afternoon', gpio: 'GPIO 12' },
  { id: 'night', label: 'Night', gpio: 'GPIO 14' },
];

export function PillboxHardwareView({
  patient,
  medications,
  adherenceLogs,
  onSimulateLidOpen,
  onSimulateMissed,
}: PillboxHardwareViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<DoseSlot>('morning');
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const activeMeds = medications.filter((m) => m.patientId === patient.id && m.isActive);
  const todayLogs = adherenceLogs.filter((l) => l.patientId === patient.id && l.doseDate === today);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const scheduleEndpoint = `${origin}/api/device/${patient.deviceId}/schedule`;
  const eventEndpoint = `${origin}/api/device/${patient.deviceId}/event`;

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Hardware Preview + Compartment Selector */}
        <section className="surface-card overflow-hidden rounded-2xl lg:col-span-5">
          <div className="relative aspect-[4/3] w-full bg-slate-100">
            <img
              src="/src/assets/images/smart_pillbox_hardware_1795849523470.jpg"
              alt="ESP32 3-compartment Smart Pillbox with magnetic reed switches"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Smart Pillbox Unit
              </h2>
              <span className="font-mono text-xs font-medium text-teal-800">{patient.deviceId}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Assigned to {patient.fullName} <span aria-hidden="true">·</span> Caregiver{' '}
              {patient.caregiverName} ({patient.caregiverRelation})
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
              <div>
                <dt className="text-slate-500">Microcontroller</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">ESP32-WROOM-32</dd>
              </div>
              <div>
                <dt className="text-slate-500">Lid Sensors</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">3x Magnetic Reed</dd>
              </div>
              <div>
                <dt className="text-slate-500">Grace Window</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">45 min</dd>
              </div>
              <div>
                <dt className="text-slate-500">Sync Protocol</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">HTTPS REST + SSE</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Interactive 3-Compartment Reed Switch Console */}
        <section className="surface-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Compartment Reed-Switch Console
                </h2>
                <p className="text-xs text-slate-500">
                  Test real-time lid openings or missed-dose alerts before flashing your ESP32.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
                <Radio className="h-3.5 w-3.5" />
                <span>SSE Live</span>
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {SLOTS.map((slot) => {
                const slotMeds = activeMeds.filter((m) => m.slot === slot.id);
                const log = todayLogs.find((l) => l.slot === slot.id);
                const status = log?.status ?? 'pending';
                const isSelected = selectedSlot === slot.id;

                return (
                  <motion.div
                    key={slot.id}
                    onClick={() => setSelectedSlot(slot.id)}
                    className={`flex cursor-pointer flex-col justify-between gap-4 rounded-xl px-3 py-4 transition-colors sm:flex-row sm:items-center ${
                      isSelected ? 'bg-slate-50/90' : 'hover:bg-slate-50/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-display text-sm font-semibold text-slate-900">
                          {slot.label}
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {patient.slotTimes[slot.id]}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono text-xs text-slate-400">{slot.gpio}</span>
                      </div>

                      <p className="text-xs text-slate-600">
                        {slotMeds.length > 0
                          ? slotMeds.map((m) => `${m.name} (${m.dosage})`).join(', ')
                          : 'No medicines assigned'}
                      </p>

                      <div className="pt-0.5 text-xs font-semibold">
                        {status === 'taken' ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              Reed Opened ({log?.source === 'esp32_reed' ? 'Hardware' : 'Verified'})
                            </span>
                          </span>
                        ) : status === 'missed' ? (
                          <span className="inline-flex items-center gap-1.5 text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Missed Window — Caregiver Alert Sent</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Waiting for Lid Open</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        disabled={busySlot !== null}
                        onClick={async (e) => {
                          e.stopPropagation();
                          setBusySlot(`${slot.id}-open`);
                          try {
                            await onSimulateLidOpen(slot.id);
                          } finally {
                            setBusySlot(null);
                          }
                        }}
                        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                      >
                        {busySlot === `${slot.id}-open` ? 'Logging...' : 'Simulate Lid Open'}
                      </motion.button>

                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        disabled={busySlot !== null}
                        onClick={async (e) => {
                          e.stopPropagation();
                          setBusySlot(`${slot.id}-miss`);
                          try {
                            await onSimulateMissed(slot.id);
                          } finally {
                            setBusySlot(null);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-red-300 hover:text-red-700 disabled:opacity-50 whitespace-nowrap"
                      >
                        Simulate Missed
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Live ESP32 REST Contract */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-teal-700" />
          <h3 className="font-display text-sm font-semibold text-slate-900">
            ESP32 Firmware REST Endpoints (Ready When You Connect Hardware)
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Point your physical ESP32 microcontroller directly to these endpoints for real-time
          closed-loop syncing.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-teal-800">
                GET Schedule Sync
              </span>
              <button
                type="button"
                onClick={() => copyText('get', scheduleEndpoint)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {copiedKey === 'get' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'get' ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>
            <p className="mt-2 break-all font-mono text-xs text-slate-700">{scheduleEndpoint}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-teal-800">
                POST Reed-Switch Event
              </span>
              <button
                type="button"
                onClick={() => copyText('post', eventEndpoint)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {copiedKey === 'post' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'post' ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>
            <p className="mt-2 break-all font-mono text-xs text-slate-700">{eventEndpoint}</p>
            <p className="mt-1.5 font-mono text-[11px] text-slate-500">
              Body: {'{"slot":"morning","source":"esp32_reed"}'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
