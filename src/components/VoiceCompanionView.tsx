import { useRef, useState } from 'react';
import { Loader2, Mic, Send, ShieldAlert, Square, Volume2 } from 'lucide-react';
import type { Medication, Patient, VaultDocument, VoiceTurn } from '../types';
import { LANG_FULL_NAMES, VOICE_SAMPLE_PROMPTS } from '../utils/localization';

interface VoiceCompanionViewProps {
  patient: Patient;
  medications: Medication[];
  documents: VaultDocument[];
}

export function VoiceCompanionView({
  patient,
  medications,
  documents,
}: VoiceCompanionViewProps) {
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [textInput, setTextInput] = useState('');
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const activeMeds = medications.filter((m) => m.patientId === patient.id && m.isActive);
  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const samples = VOICE_SAMPLE_PROMPTS[patient.preferredLanguage];

  const playAudio = (turnId: string, base64: string, mimeType: string) => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    audioElRef.current = audio;
    setPlayingId(turnId);
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
  };

  const submitVoiceQuery = async (payload: {
    textQuery?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    setProcessing(true);
    setErrorMsg('');

    const optimisticId = `u-${Date.now()}`;
    if (payload.textQuery) {
      setTurns((prev) => [
        ...prev,
        {
          id: optimisticId,
          role: 'user',
          text: payload.textQuery!,
          language: patient.preferredLanguage,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }

    try {
      const res = await fetch('/api/voice/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: patient.id,
          language: patient.preferredLanguage,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Voice assistant request failed.');
      }

      if (!payload.textQuery && data.transcript) {
        setTurns((prev) => [
          ...prev,
          {
            id: optimisticId,
            role: 'user',
            text: data.transcript,
            language: patient.preferredLanguage,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }

      const replyId = `a-${Date.now()}`;
      setTurns((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: data.replyText,
          language: patient.preferredLanguage,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          audioBase64: data.audioBase64,
          audioMimeType: data.audioMimeType,
          engine: data.engine,
        },
      ]);

      if (data.audioBase64 && data.audioMimeType) {
        playAudio(replyId, data.audioBase64, data.audioMimeType);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach voice assistant.');
    } finally {
      setProcessing(false);
    }
  };

  const startRecording = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const resStr = String(reader.result || '');
          const b64 = resStr.split(',')[1] || '';
          if (b64) {
            submitVoiceQuery({
              audioBase64: b64,
              audioMimeType: blob.type || 'audio/webm',
            });
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg('Microphone access was denied. You can still type or tap a sample question below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Interactive Voice Conversation Studio */}
      <section className="flex min-h-[560px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Vernacular Voice Companion
            </h2>
            <p className="text-xs text-slate-500">
              Speaking with {patient.fullName} in {LANG_FULL_NAMES[patient.preferredLanguage]}{' '}
              <span aria-hidden="true">·</span> Grounded on Health Vault records
            </p>
          </div>
          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => setTurns([])}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Clear Conversation
            </button>
          )}
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {turns.length === 0 ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <Volume2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Ask about medicines or lab reports in {LANG_FULL_NAMES[patient.preferredLanguage]}
              </h3>
              <p className="mt-1.5 text-sm text-slate-500">
                Tap the microphone button below to speak naturally, or try one of these common
                patient questions:
              </p>

              <div className="mt-6 space-y-2 text-left">
                {samples.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={processing}
                    onClick={() => submitVoiceQuery({ textQuery: q })}
                    className="block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 transition-colors hover:border-teal-700 hover:bg-teal-50/40"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <p>{turn.text}</p>
                  {turn.role === 'assistant' && turn.audioBase64 && turn.audioMimeType && (
                    <button
                      type="button"
                      onClick={() => playAudio(turn.id, turn.audioBase64!, turn.audioMimeType!)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{playingId === turn.id ? 'Playing Audio...' : 'Listen Again'}</span>
                    </button>
                  )}
                </div>
                <span className="mt-1 px-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  {turn.role === 'user' ? patient.fullName : 'Health Mithra'} · {turn.timestamp}
                </span>
              </div>
            ))
          )}

          {processing && (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
              <span>Preparing grounded audio response in {LANG_FULL_NAMES[patient.preferredLanguage]}...</span>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-lg bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Input Controls */}
        <div className="border-t border-slate-200 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={processing}
              onClick={recording ? stopRecording : startRecording}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                recording
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-teal-700 hover:bg-teal-800 disabled:opacity-50'
              }`}
            >
              {recording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Recording</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span>Speak Question</span>
                </>
              )}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (textInput.trim() && !processing) {
                  const q = textInput.trim();
                  setTextInput('');
                  submitVoiceQuery({ textQuery: q });
                }
              }}
              className="flex flex-1 items-center gap-2"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`Type a question in ${LANG_FULL_NAMES[patient.preferredLanguage]} or English...`}
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={processing || !textInput.trim()}
                aria-label="Send question"
                className="inline-flex items-center justify-center rounded-lg bg-slate-900 p-2.5 text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Right: Grounded Clinical Context */}
      <aside className="space-y-6 lg:col-span-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Grounded Patient Context
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Answers are strictly restricted to these verified records for {patient.fullName}.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Active Medications ({activeMeds.length})
              </p>
              <ul className="mt-2 divide-y divide-slate-100 text-xs">
                {activeMeds.map((m) => (
                  <li key={m.id} className="flex items-baseline justify-between gap-2 py-2">
                    <span className="font-medium text-slate-900">{m.name}</span>
                    <span className="font-mono text-slate-500 capitalize">{m.slot}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-slate-500">
                Vault Documents ({patientDocs.length})
              </p>
              <ul className="mt-2 space-y-2 text-xs">
                {patientDocs.slice(0, 3).map((d) => (
                  <li key={d.id} className="text-slate-700">
                    <span className="font-medium text-slate-900">{d.title}</span>{' '}
                    <span className="font-mono text-slate-400 tabular-nums">
                      ({d.recordedDate})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Clinical Safety Guardrail
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Health Mithra explains existing prescriptions and lab reports in simple language. It
                never prescribes new medicines or alters doses, and escalates urgent symptoms to{' '}
                {patient.attendingDoctor}.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
