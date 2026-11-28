import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Send, ShieldAlert, Square, Volume2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Medication, Patient, VaultDocument, VoiceTurn } from '../types';
import { parseApiJson } from '../utils/api';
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
  const [autoPlay, setAutoPlay] = useState(true);
  const [audioLevels, setAudioLevels] = useState<number[]>(new Array(12).fill(0.18));
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const activeMeds = medications.filter((m) => m.patientId === patient.id && m.isActive);
  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const samples = VOICE_SAMPLE_PROMPTS[patient.preferredLanguage];

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, processing]);

  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const playAudio = (turnId: string, base64: string, mimeType: string) => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    let audioSrc = `data:${mimeType};base64,${base64}`;
    try {
      const byteStr = atob(base64);
      const bytes = new Uint8Array(byteStr.length);
      for (let i = 0; i < byteStr.length; i++) {
        bytes[i] = byteStr.charCodeAt(i);
      }
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType || 'audio/wav' }));
      audioUrlRef.current = blobUrl;
      audioSrc = blobUrl;
    } catch {
      // Fall back to data URI if atob fails
    }

    const audio = new Audio(audioSrc);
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
      const data = await parseApiJson<{
        error?: string;
        transcript?: string;
        replyText?: string;
        audioBase64?: string | null;
        audioMimeType?: string | null;
        engine?: string;
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Voice assistant request failed.');
      }

      if (!payload.textQuery && data.transcript) {
        const transcriptText = data.transcript;
        setTurns((prev) => [
          ...prev,
          {
            id: optimisticId,
            role: 'user',
            text: transcriptText,
            language: patient.preferredLanguage,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }

      const replyId = `a-${Date.now()}`;
      const replyText = data.replyText ?? '';
      setTurns((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: replyText,
          language: patient.preferredLanguage,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          audioBase64: data.audioBase64 ?? null,
          audioMimeType: data.audioMimeType ?? null,
          engine: data.engine,
        },
      ]);

      if (autoPlay && data.audioBase64 && data.audioMimeType) {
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
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenType = preferredTypes.find(
        (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
      );
      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];

      // Real-time Web Audio visualizer
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      const freqData = new Uint8Array(analyser.frequencyBinCount);

      const updateLevels = () => {
        analyser.getByteFrequencyData(freqData);
        const bars = Array.from({ length: 12 }, (_, idx) => {
          const v = freqData[idx % freqData.length] / 255;
          return Math.max(0.16, Math.min(1, v * 1.35));
        });
        setAudioLevels(bars);
        rafRef.current = requestAnimationFrame(updateLevels);
      };
      updateLevels();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        setAudioLevels(new Array(12).fill(0.18));
        ctx.close().catch(() => undefined);
        stream.getTracks().forEach((t) => t.stop());

        const mime = recorder.mimeType || chosenType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size < 256) {
          setErrorMsg('No audio was captured. Please hold Speak a little longer or type your question.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const resStr = String(reader.result || '');
          const b64 = resStr.split(',')[1] || '';
          if (b64) {
            submitVoiceQuery({
              audioBase64: b64,
              audioMimeType: mime.split(';')[0] || 'audio/webm',
            });
          } else {
            setErrorMsg('Could not read recorded audio. Please try again.');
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
      {/* Left: Voice Studio */}
      <section className="surface-card flex min-h-[580px] flex-col rounded-2xl lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Vernacular Voice Companion
            </h2>
            <p className="text-xs text-slate-500">
              Speaking with {patient.fullName} in {LANG_FULL_NAMES[patient.preferredLanguage]}{' '}
              <span aria-hidden="true">·</span> Powered by Sarvam AI & Health Vault
            </p>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={autoPlay}
                onChange={(e) => setAutoPlay(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span>Auto-play speech</span>
            </label>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => setTurns([])}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Conversation Area */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {turns.length === 0 ? (
            <div className="mx-auto max-w-xl py-4 text-center">
              {/* Tactile Speak Orb */}
              <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                {recording && (
                  <motion.span
                    initial={{ scale: 0.9, opacity: 0.6 }}
                    animate={{ scale: 1.45, opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-red-500/30"
                    aria-hidden="true"
                  />
                )}
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  disabled={processing}
                  onClick={recording ? stopRecording : startRecording}
                  aria-label={recording ? 'Stop recording' : 'Tap to speak question'}
                  className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-colors ${
                    recording
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-teal-700 hover:bg-teal-800 disabled:opacity-50'
                  }`}
                >
                  {recording ? <Square className="h-7 w-7 fill-current" /> : <Mic className="h-8 w-8" />}
                </motion.button>
              </div>

              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                {recording
                  ? `Listening in ${LANG_FULL_NAMES[patient.preferredLanguage]}...`
                  : `Tap the mic and ask in ${LANG_FULL_NAMES[patient.preferredLanguage]}`}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Or tap any common patient question below to hear an instant response:
              </p>

              {/* Sample Prompts with English translations */}
              <div className="mt-6 space-y-2.5 text-left">
                {samples.map((q) => (
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.99 }}
                    key={q.text}
                    type="button"
                    disabled={processing}
                    onClick={() => submitVoiceQuery({ textQuery: q.text })}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition-colors hover:border-teal-700 hover:bg-teal-50/40"
                  >
                    <div className="text-sm font-medium text-slate-900">{q.text}</div>
                    {q.translation && (
                      <div className="mt-0.5 text-xs text-slate-500">{q.translation}</div>
                    )}
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {turns.map((turn) => (
                <motion.div
                  key={turn.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      turn.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  >
                    <p>{turn.text}</p>
                    {turn.role === 'assistant' && turn.audioBase64 && turn.audioMimeType && (
                      <div className="mt-3 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => playAudio(turn.id, turn.audioBase64!, turn.audioMimeType!)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{playingId === turn.id ? 'Playing...' : 'Listen'}</span>
                        </button>

                        {playingId === turn.id && (
                          <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
                            {[0.6, 1, 0.45, 0.85, 0.5].map((h, i) => (
                              <motion.span
                                key={i}
                                animate={{ scaleY: [0.35, h, 0.35] }}
                                transition={{
                                  repeat: Infinity,
                                  duration: 0.65,
                                  delay: i * 0.08,
                                }}
                                style={{ transformOrigin: 'bottom' }}
                                className="h-4 w-1 rounded-full bg-teal-700"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 font-mono text-[11px] text-slate-400 tabular-nums">
                    {turn.role === 'user' ? patient.fullName : turn.engine || 'Health Mithra'} ·{' '}
                    {turn.timestamp}
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {processing && (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
              <span>
                Generating grounded audio response in {LANG_FULL_NAMES[patient.preferredLanguage]}...
              </span>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}
          <div ref={feedEndRef} />
        </div>

        {/* Bottom Controls + Live Mic Visualizer */}
        <div className="border-t border-slate-200 p-4">
          {recording && (
            <div className="mb-3 flex items-center justify-between rounded-xl bg-red-50/70 px-4 py-2">
              <span className="text-xs font-semibold text-red-700">
                Recording microphone... tap Stop when finished
              </span>
              <div className="flex h-6 items-center gap-1">
                {audioLevels.map((lvl, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-red-600 transition-transform duration-75"
                    style={{ height: '20px', transform: `scaleY(${lvl})` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              disabled={processing}
              onClick={recording ? stopRecording : startRecording}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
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
            </motion.button>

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
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={processing || !textInput.trim()}
                aria-label="Send question"
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 p-2.5 text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Right: Grounded Context Sidebar */}
      <aside className="space-y-6 lg:col-span-4">
        <div className="surface-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Grounded Patient Context
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Answers are strictly restricted to verified records for {patient.fullName}.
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
                Health Vault Records ({patientDocs.length})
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

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Clinical Safety Guardrail
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Health Mithra explains existing prescriptions and lab reports in simple words. It
                never diagnoses or alters doses, and escalates urgent symptoms to{' '}
                {patient.attendingDoctor}.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
