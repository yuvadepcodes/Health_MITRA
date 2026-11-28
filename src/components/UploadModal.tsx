import { useState, type ChangeEvent } from 'react';
import { FileUp, Image as ImageIcon, Loader2, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DocumentType, LanguageCode, Medication, Patient, VaultDocument } from '../types';
import { parseApiJson } from '../utils/api';
import {
  fetchSpandanaRealPrescriptionDemo,
  LANG_FULL_NAMES,
  renderSampleClinicalDocument,
} from '../utils/localization';

interface UploadModalProps {
  open: boolean;
  patient: Patient;
  onClose: () => void;
  onParsedSuccess: (
    doc: VaultDocument,
    meds: Medication[],
    updatedImmediately?: boolean
  ) => void;
}

export function UploadModal({ open, patient, onClose, onParsedSuccess }: UploadModalProps) {
  const [docType, setDocType] = useState<DocumentType>('prescription');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [base64Data, setBase64Data] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [parsing, setParsing] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Please select a PNG, JPEG, WEBP, or PDF medical document.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const b64 = result.split(',')[1] || '';
      setFileName(file.name);
      setMimeType(file.type);
      setBase64Data(b64);
      setPreviewUrl(file.type.startsWith('image/') ? result : '');
    };
    reader.readAsDataURL(file);
  };

  const handleLoadRealDemoRx = async () => {
    setErrorMsg('');
    setDocType('prescription');
    setLoadingDemo(true);
    try {
      const sample = await fetchSpandanaRealPrescriptionDemo();
      setFileName(sample.fileName);
      setMimeType(sample.mimeType);
      setBase64Data(sample.base64Data);
      setPreviewUrl(sample.previewDataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load prescription photo.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleLoadSampleLab = () => {
    setErrorMsg('');
    setDocType('lab_report');
    const sample = renderSampleClinicalDocument('lab_report');
    setFileName(sample.fileName);
    setMimeType(sample.mimeType);
    setBase64Data(sample.base64Data);
    setPreviewUrl(sample.previewDataUrl);
  };

  const handleSubmit = async () => {
    if (!base64Data || !mimeType) {
      setErrorMsg('Please choose a prescription photo or load the demo prescription first.');
      return;
    }
    setParsing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/records/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: patient.id,
          docType,
          fileName,
          base64Data,
          mimeType,
          targetLanguage: patient.preferredLanguage as LanguageCode,
        }),
      });
      const data = await parseApiJson<{
        error?: string;
        document: VaultDocument;
        medications?: Medication[];
        updatedImmediately?: boolean;
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Could not parse document.');
      }
      onParsedSuccess(
        data.document,
        Array.isArray(data.medications) ? data.medications : [],
        Boolean(data.updatedImmediately)
      );
      setFileName('');
      setBase64Data('');
      setPreviewUrl('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected parsing error.');
    } finally {
      setParsing(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-modal-title"
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 id="upload-modal-title" className="font-display text-lg font-bold text-slate-900">
                  Upload Real Prescription or Lab Record
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Reads clinic prescriptions, updates {patient.fullName}’s schedule, and translates
                  notes into {LANG_FULL_NAMES[patient.preferredLanguage]}.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close upload dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Document Category</label>
                <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      ['prescription', 'Prescription'],
                      ['lab_report', 'Lab Report'],
                      ['discharge_summary', 'Consultation Note'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setDocType(value)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        docType === value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-700">
                  Demo preset or upload your photo below:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={loadingDemo}
                    onClick={handleLoadRealDemoRx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/25 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-50 whitespace-nowrap"
                  >
                    {loadingDemo ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImageIcon className="h-3 w-3" />
                    )}
                    <span>Load Spandana Clinic Rx</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleLab}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-700 hover:text-teal-800 whitespace-nowrap"
                  >
                    Sample CBC Lab
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-6 text-center transition-colors hover:border-teal-700 hover:bg-teal-50/30">
                <FileUp className="h-7 w-7 text-teal-700/70" />
                <span className="mt-2 text-sm font-semibold text-slate-900">
                  {fileName ? fileName : 'Upload a real prescription photo or lab PDF'}
                </span>
                <span className="mt-1 text-xs text-slate-500">PNG, JPEG, WEBP, or PDF up to 10 MB</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {previewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={previewUrl}
                    alt="Selected clinical document preview"
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              )}

              {errorMsg && (
                <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={parsing || !base64Data}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
              >
                {parsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Reading Prescription...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Extract & Update Care Plan</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
