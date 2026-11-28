import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  DocumentType,
  DoseSlot,
  LanguageCode,
  MealTiming,
  Medication,
  Patient,
  VaultDocument,
} from '../types';
import { parseApiJson } from '../utils/api';
import { LANG_FULL_NAMES } from '../utils/localization';

interface HealthVaultViewProps {
  patient: Patient;
  documents: VaultDocument[];
  medications: Medication[];
  selectedDocId: string | null;
  onSelectDoc: (id: string) => void;
  onVerifyDocument: (
    docId: string,
    editedMeds: Medication[],
    replaceExisting: boolean
  ) => Promise<void>;
  onOpenUpload: () => void;
}

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  prescription: 'Prescription',
  lab_report: 'Lab Report',
  discharge_summary: 'Consultation Note',
};

export function HealthVaultView({
  patient,
  documents,
  medications,
  selectedDocId,
  onSelectDoc,
  onVerifyDocument,
  onOpenUpload,
}: HealthVaultViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [summaryLang, setSummaryLang] = useState<'local' | 'en'>('local');
  const [editableMeds, setEditableMeds] = useState<Medication[]>([]);
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [savingVerify, setSavingVerify] = useState(false);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const filteredDocs = patientDocs.filter((d) => {
    const matchesType = typeFilter === 'all' || d.docType === typeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.doctorOrLab.toLowerCase().includes(q) ||
      d.summaryEn.toLowerCase().includes(q) ||
      (d.hospitalName ?? '').toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? patientDocs[0] ?? null;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setTtsPlaying(false);
    }
    if (activeDoc) {
      setEditableMeds(
        medications.filter((m) => m.documentId === activeDoc.id).map((m) => ({ ...m }))
      );
      setReplaceExisting(activeDoc.docType === 'prescription');
    } else {
      setEditableMeds([]);
    }
  }, [activeDoc?.id, medications]);

  const handleAddMedRow = () => {
    if (!activeDoc) return;
    setEditableMeds((prev) => [
      ...prev,
      {
        id: `med-new-${Date.now()}`,
        patientId: patient.id,
        documentId: activeDoc.id,
        name: '',
        dosage: '1 tablet',
        slot: 'morning',
        mealTiming: 'after_food',
        durationDays: 30,
        purposeSimple: 'Daily prescribed medicine',
        isActive: false,
      },
    ]);
  };

  const handleConfirmVerify = async () => {
    if (!activeDoc) return;
    setSavingVerify(true);
    try {
      await onVerifyDocument(
        activeDoc.id,
        editableMeds.filter((m) => m.name.trim().length > 0),
        replaceExisting
      );
    } finally {
      setSavingVerify(false);
    }
  };

  const handleSpeakSummary = async () => {
    if (!activeDoc) return;
    if (ttsPlaying && audioRef.current) {
      audioRef.current.pause();
      setTtsPlaying(false);
      return;
    }

    const useLocal = summaryLang === 'local' && Boolean(activeDoc.summaryLocal);
    const text = useLocal ? activeDoc.summaryLocal : activeDoc.summaryEn;
    const language = useLocal ? patient.preferredLanguage : 'en';

    setTtsLoading(true);
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language }),
      });
      const data = await parseApiJson<{ audioBase64?: string; audioMimeType?: string }>(res);
      if (res.ok && data.audioBase64) {
        const audio = new Audio(`data:${data.audioMimeType};base64,${data.audioBase64}`);
        audioRef.current = audio;
        setTtsPlaying(true);
        audio.onended = () => setTtsPlaying(false);
        audio.onerror = () => setTtsPlaying(false);
        await audio.play();
      }
    } finally {
      setTtsLoading(false);
    }
  };

  const localLangLabel: Record<LanguageCode, string> = {
    kn: 'Kannada (ಕನ್ನಡ)',
    hi: 'Hindi (हिन्दी)',
    en: 'Simple English',
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prescriptions, labs, doctors..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {(
            [
              ['all', 'All Records'],
              ['prescription', 'Prescriptions'],
              ['lab_report', 'Lab Reports'],
              ['discharge_summary', 'Consultations'],
            ] as const
          ).map(([key, label]) => {
            const active = typeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="vault-filter-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
            No matching medical records
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Upload a clinic prescription or lab report to translate notes and update daily schedules.
          </p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>Upload Prescription</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Timeline */}
          <aside className="surface-card overflow-hidden rounded-2xl lg:col-span-5">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Longitudinal Timeline ({filteredDocs.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {filteredDocs.map((doc) => {
                const selected = activeDoc?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onSelectDoc(doc.id)}
                    className={`block w-full px-5 py-4 text-left transition-colors ${
                      selected ? 'bg-teal-50/75' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {DOC_TYPE_LABELS[doc.docType]} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono tabular-nums">{doc.recordedDate}</span>
                      </span>
                      {doc.isVerified ? (
                        <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                          Verified
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700 whitespace-nowrap">
                          Needs Review
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 font-display text-sm font-semibold text-slate-900">
                      {doc.title}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">{doc.doctorOrLab}</div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Detail Panel */}
          {activeDoc && (
            <AnimatePresence mode="wait">
              <motion.section
                key={activeDoc.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="surface-card space-y-6 rounded-2xl p-6 lg:col-span-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{DOC_TYPE_LABELS[activeDoc.docType]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{activeDoc.recordedDate}</span>
                      {activeDoc.registrationNo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">ID {activeDoc.registrationNo}</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                      {activeDoc.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-600">{activeDoc.doctorOrLab}</p>
                  </div>

                  {activeDoc.isVerified ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Active Care Schedule</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                      <AlertCircle className="h-4 w-4" />
                      <span>Awaiting Confirmation</span>
                    </div>
                  )}
                </div>

                {/* Authentic Clinic Prescription Slip Replica when prescription rows exist */}
                {activeDoc.prescriptionRows && activeDoc.prescriptionRows.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-slate-300 bg-[#fcfcf9]">
                    <div className="border-b border-slate-300 bg-sky-50/70 px-4 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold tracking-tight text-sky-900 uppercase">
                            {activeDoc.hospitalName || patient.attendingHospital}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-700">
                            Patient:{' '}
                            <span className="font-semibold">
                              {activeDoc.patientNameOnDoc || patient.fullName}
                            </span>{' '}
                            <span aria-hidden="true">·</span> Age:{' '}
                            <span className="font-mono">
                              {activeDoc.patientAgeOnDoc || `${patient.age}Y`}
                            </span>
                          </p>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-600 tabular-nums">
                          {activeDoc.registrationNo && <div>ID: {activeDoc.registrationNo}</div>}
                          <div>Date: {activeDoc.recordedDate}</div>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-300 bg-slate-100/70 text-[11px] font-semibold text-slate-700">
                            <th className="w-12 border-r border-slate-200 px-3 py-2 text-center">
                              SL
                            </th>
                            <th className="border-r border-slate-200 px-3 py-2">Drug</th>
                            <th className="w-20 border-r border-slate-200 px-2 py-2 text-center">
                              Morning
                            </th>
                            <th className="w-20 border-r border-slate-200 px-2 py-2 text-center">
                              Afternoon
                            </th>
                            <th className="w-20 border-r border-slate-200 px-2 py-2 text-center">
                              Evening
                            </th>
                            <th className="px-3 py-2">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {activeDoc.prescriptionRows.map((row, idx) => (
                            <tr key={idx}>
                              <td className="border-r border-slate-200 px-3 py-2.5 text-center font-mono text-slate-500 tabular-nums">
                                {row.slNo ?? idx + 1}
                              </td>
                              <td className="border-r border-slate-200 px-3 py-2.5 font-medium text-slate-900">
                                <span>{row.drug}</span>
                                {row.quantity && (
                                  <span className="ml-2 font-mono text-[11px] text-slate-500">
                                    ({row.quantity})
                                  </span>
                                )}
                              </td>
                              <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono font-semibold text-slate-900 tabular-nums">
                                {row.morning}
                              </td>
                              <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono font-semibold text-slate-900 tabular-nums">
                                {row.afternoon}
                              </td>
                              <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono font-semibold text-slate-900 tabular-nums">
                                {row.evening}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">{row.remarks || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-600">
                      <span>Digitized Clinic Prescription Slip</span>
                      <span className="font-semibold text-slate-800">{activeDoc.doctorOrLab}</span>
                    </div>
                  </div>
                )}

                {/* Bilingual Plain-Language Summary + Read Aloud */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Plain-Language Translation
                    </h3>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={ttsLoading}
                        onClick={handleSpeakSummary}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-50/40 whitespace-nowrap"
                      >
                        {ttsLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {ttsPlaying
                            ? 'Stop Audio'
                            : `Listen (${
                                summaryLang === 'local'
                                  ? LANG_FULL_NAMES[patient.preferredLanguage]
                                  : 'English'
                              })`}
                        </span>
                      </button>

                      <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() => setSummaryLang('local')}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                            summaryLang === 'local'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          {localLangLabel[patient.preferredLanguage]}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSummaryLang('en')}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                            summaryLang === 'en'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          English
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                    {summaryLang === 'local' && activeDoc.summaryLocal
                      ? activeDoc.summaryLocal
                      : activeDoc.summaryEn}
                  </p>
                </div>

                {/* Biomarkers Table */}
                {activeDoc.flaggedMarkers.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Extracted Lab Biomarkers
                    </h3>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                            <th className="px-3.5 py-2.5 font-medium">Biomarker</th>
                            <th className="px-3.5 py-2.5 font-medium">Result</th>
                            <th className="px-3.5 py-2.5 font-medium">Reference</th>
                            <th className="px-3.5 py-2.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeDoc.flaggedMarkers.map((marker, idx) => (
                            <tr key={idx}>
                              <td className="px-3.5 py-3 align-top">
                                <div className="font-semibold text-slate-900">{marker.name}</div>
                                <div className="mt-0.5 text-slate-500">
                                  {summaryLang === 'local' && marker.simpleMeaningLocal
                                    ? marker.simpleMeaningLocal
                                    : marker.simpleMeaningEn}
                                </div>
                              </td>
                              <td className="px-3.5 py-3 align-top font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                {marker.value}
                              </td>
                              <td className="px-3.5 py-3 align-top font-mono text-slate-500 tabular-nums whitespace-nowrap">
                                {marker.referenceRange}
                              </td>
                              <td className="px-3.5 py-3 align-top font-semibold whitespace-nowrap">
                                {marker.status === 'high' ? (
                                  <span className="text-red-700">Elevated</span>
                                ) : marker.status === 'borderline' ? (
                                  <span className="text-amber-700">Borderline</span>
                                ) : (
                                  <span className="text-emerald-700">Normal</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Medication Schedule & HITL Verification */}
                {(editableMeds.length > 0 || !activeDoc.isVerified) && (
                  <div className="border-t border-slate-200 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-semibold text-slate-900">
                          {activeDoc.isVerified
                            ? 'Confirmed Daily Medication Schedule'
                            : 'Confirm Extracted Medications Before Updating Schedule'}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Review extracted dosages and daily meal slots for {patient.fullName}.
                        </p>
                      </div>
                      {!activeDoc.isVerified && (
                        <button
                          type="button"
                          onClick={handleAddMedRow}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Row</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {editableMeds.map((med, idx) =>
                        activeDoc.isVerified ? (
                          <div
                            key={med.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                          >
                            <div>
                              <span className="font-semibold text-slate-900">{med.name}</span>
                              <span className="ml-2 font-mono text-xs text-slate-500 tabular-nums">
                                {med.dosage}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600">
                              <span className="font-medium text-slate-900 capitalize">
                                {med.slot}
                              </span>{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span>{med.mealTiming.replace('_', ' ')}</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={med.id}
                            className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-12 sm:items-center"
                          >
                            <input
                              type="text"
                              value={med.name}
                              onChange={(e) => {
                                const next = [...editableMeds];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setEditableMeds(next);
                              }}
                              placeholder="Medicine name"
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:col-span-4"
                            />
                            <input
                              type="text"
                              value={med.dosage}
                              onChange={(e) => {
                                const next = [...editableMeds];
                                next[idx] = { ...next[idx], dosage: e.target.value };
                                setEditableMeds(next);
                              }}
                              placeholder="Dosage"
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-700 sm:col-span-3"
                            />
                            <select
                              value={med.slot}
                              onChange={(e) => {
                                const next = [...editableMeds];
                                next[idx] = { ...next[idx], slot: e.target.value as DoseSlot };
                                setEditableMeds(next);
                              }}
                              className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700 sm:col-span-2"
                            >
                              <option value="morning">Morning</option>
                              <option value="afternoon">Afternoon</option>
                              <option value="night">Night</option>
                            </select>
                            <select
                              value={med.mealTiming}
                              onChange={(e) => {
                                const next = [...editableMeds];
                                next[idx] = {
                                  ...next[idx],
                                  mealTiming: e.target.value as MealTiming,
                                };
                                setEditableMeds(next);
                              }}
                              className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700 sm:col-span-2"
                            >
                              <option value="before_food">Before food</option>
                              <option value="after_food">After food</option>
                              <option value="anytime">Anytime</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setEditableMeds((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Remove medication row"
                              className="flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 sm:col-span-1"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )
                      )}
                    </div>

                    {!activeDoc.isVerified && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={replaceExisting}
                            onChange={(e) => setReplaceExisting(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                          />
                          <span>Replace previous active medications with this prescription</span>
                        </label>

                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          type="button"
                          disabled={savingVerify}
                          onClick={handleConfirmVerify}
                          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {savingVerify ? 'Updating Care Plan...' : 'Confirm & Update Care Plan'}
                          </span>
                        </motion.button>
                      </div>
                    )}
                  </div>
                )}

                {activeDoc.previewDataUrl && (
                  <div className="border-t border-slate-200 pt-5">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Original Uploaded Document Photo
                    </h3>
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <img
                        src={activeDoc.previewDataUrl}
                        alt={activeDoc.title}
                        referrerPolicy="no-referrer"
                        className="max-h-96 w-full object-contain"
                      />
                    </div>
                  </div>
                )}
              </motion.section>
            </AnimatePresence>
          )}
        </div>
      )}
    </div>
  );
}
