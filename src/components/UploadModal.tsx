import { useState, type ChangeEvent } from 'react';
import { FileUp, Loader2, Sparkles, X } from 'lucide-react';
import type { DocumentType, LanguageCode, Patient, VaultDocument } from '../types';
import { LANG_FULL_NAMES, renderSampleClinicalDocument } from '../utils/localization';

interface UploadModalProps {
  open: boolean;
  patient: Patient;
  onClose: () => void;
  onParsedSuccess: (doc: VaultDocument) => void;
}

export function UploadModal({ open, patient, onClose, onParsedSuccess }: UploadModalProps) {
  const [docType, setDocType] = useState<DocumentType>('prescription');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [base64Data, setBase64Data] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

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

  const handleLoadSample = (kind: 'prescription' | 'lab_report') => {
    setErrorMsg('');
    setDocType(kind);
    const sample = renderSampleClinicalDocument(kind);
    setFileName(sample.fileName);
    setMimeType(sample.mimeType);
    setBase64Data(sample.base64Data);
    setPreviewUrl(sample.previewDataUrl);
  };

  const handleSubmit = async () => {
    if (!base64Data || !mimeType) {
      setErrorMsg('Please choose a medical file or load a sample document first.');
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
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not parse document.');
      }
      onParsedSuccess(data.document);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="relative z-10 w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-bold text-slate-900">
              Upload to Health Vault
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Extracts schedules and translates clinical notes into{' '}
              {LANG_FULL_NAMES[patient.preferredLanguage]} for {patient.fullName}.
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
          {/* Document Type */}
          <div>
            <label className="block text-xs font-medium text-slate-700">Document Category</label>
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['prescription', 'Prescription'],
                  ['lab_report', 'Lab Report'],
                  ['discharge_summary', 'Discharge Note'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDocType(value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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

          {/* Quick Sample Triggers */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-xs text-slate-600">Need a document to test live extraction?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleLoadSample('prescription')}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                Sample Prescription
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample('lab_report')}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                Sample Lab Report
              </button>
            </div>
          </div>

          {/* File Dropzone */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-6 text-center transition-colors hover:border-teal-700 hover:bg-teal-50/30">
            <FileUp className="h-7 w-7 text-slate-400" />
            <span className="mt-2 text-sm font-medium text-slate-900">
              {fileName ? fileName : 'Choose a prescription photo or lab PDF'}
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
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <img
                src={previewUrl}
                alt="Selected clinical document preview"
                referrerPolicy="no-referrer"
                className="max-h-48 w-full object-contain"
              />
            </div>
          )}

          {errorMsg && (
            <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsing || !base64Data}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
          >
            {parsing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Document...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Extract & Translate</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
