import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createInitialClinicalState, SEED_PATIENT_IDS } from './store';
import type {
  AdherenceLog,
  CareAlert,
  DoseSlot,
  LanguageCode,
  Medication,
  VaultDocument,
} from '../src/types';

dotenv.config();

const state = createInitialClinicalState();

// Server-side Gemini client (API key remains strictly server-side)
const geminiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function normalizeSupabaseUrl(raw: string | undefined): { url: string | null; note?: string } {
  if (!raw) return { url: null };
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const dashboardMatch = parsed.pathname.match(/\/project\/([a-z0-9]+)/i);
    if (parsed.hostname === 'supabase.com' && dashboardMatch) {
      return {
        url: `https://${dashboardMatch[1]}.supabase.co`,
        note: 'Normalized dashboard URL to Project API URL',
      };
    }
    if (parsed.pathname && parsed.pathname !== '/') {
      return {
        url: parsed.origin,
        note: 'Stripped extra path from SUPABASE_URL',
      };
    }
    return { url: parsed.origin };
  } catch {
    return { url: trimmed };
  }
}

const normalizedSupa = normalizeSupabaseUrl(process.env.SUPABASE_URL);

// Supabase server client for syncing with the Health_mithra project
export const supabaseAdmin: SupabaseClient | null =
  normalizedSupa.url && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(normalizedSupa.url, process.env.SUPABASE_SERVICE_ROLE_KEY.trim())
    : null;

async function generateWithFallback(
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  if (!geminiClient) throw new Error('Gemini client not initialized');
  const modelsToTry = [params.model, 'gemini-3.1-flash-lite'];
  let lastErr: unknown;
  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await geminiClient.models.generateContent({ ...params, model });
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('503') && !msg.includes('UNAVAILABLE') && !msg.includes('429')) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

const sseClients = new Set<express.Response>();

function broadcastUpdate(eventType: string, payload: unknown) {
  const data = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(data);
  }
}

function isValidSlot(slot: unknown): slot is DoseSlot {
  return slot === 'morning' || slot === 'afternoon' || slot === 'night';
}

function isValidLanguage(lang: unknown): lang is LanguageCode {
  return lang === 'kn' || lang === 'hi' || lang === 'en';
}

function verifyDeviceSecret(headerSecret: string | undefined): boolean {
  const configuredSecret = process.env.ESP32_DEVICE_SECRET;
  if (!configuredSecret) return true;
  if (!headerSecret) return false;
  const a = Buffer.from(headerSecret);
  const b = Buffer.from(configuredSecret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  en: 'Simple English',
};

const SARVAM_LANG_MAP: Record<LanguageCode, string> = {
  kn: 'kn-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};

// Sync / seed Supabase tables with initial clinical state and hydrate state from DB
export async function initAndSyncSupabase(): Promise<{ ok: boolean; detail: string }> {
  if (!supabaseAdmin) return { ok: false, detail: 'Supabase env vars not set' };

  try {
    const { data: existingPatients, error: pErr } = await supabaseAdmin
      .from('patients')
      .select('*');

    if (pErr) {
      return { ok: false, detail: `patients query failed: ${pErr.message}` };
    }

    // Auto-seed Supabase tables on first run if empty
    if (!existingPatients || existingPatients.length === 0) {
      const dummyHash = crypto.createHash('sha256').update('demo-device-secret').digest('hex');

      const { error: seedErr } = await supabaseAdmin.from('patients').insert(
        state.patients.map((p) => ({
          id: p.id,
          full_name: p.fullName,
          age: p.age,
          preferred_language: p.preferredLanguage,
          device_id: p.deviceId,
          device_secret_hash: dummyHash,
          morning_time: `${p.slotTimes.morning}:00`,
          afternoon_time: `${p.slotTimes.afternoon}:00`,
          night_time: `${p.slotTimes.night}:00`,
          grace_minutes: 45,
        }))
      );

      if (seedErr) {
        return { ok: false, detail: `patients insert failed: ${seedErr.message}` };
      }

      await supabaseAdmin.from('vault_documents').insert(
        state.documents.map((d) => ({
          id: d.id,
          patient_id: d.patientId,
          doc_type: d.docType,
          file_path: `${d.patientId}/${d.fileName}`,
          plain_summary_en: d.summaryEn,
          plain_summary_local: d.summaryLocal,
          flagged_markers: d.flaggedMarkers,
          extracted_raw: {
            title: d.title,
            doctorOrLab: d.doctorOrLab,
            fileName: d.fileName,
          },
          is_verified: d.isVerified,
          recorded_date: d.recordedDate,
        }))
      );

      await supabaseAdmin.from('medications').insert(
        state.medications.map((m) => ({
          id: m.id,
          patient_id: m.patientId,
          document_id: m.documentId,
          name: m.name,
          dosage: m.dosage,
          slot: m.slot,
          meal_timing: m.mealTiming,
          duration_days: m.durationDays,
          is_active: m.isActive,
        }))
      );

      await supabaseAdmin.from('adherence_logs').insert(
        state.adherenceLogs.map((l) => ({
          id: l.id,
          patient_id: l.patientId,
          dose_date: l.doseDate,
          slot: l.slot,
          scheduled_at: `${l.doseDate}T${l.scheduledTime}:00+05:30`,
          taken_at: l.takenAt,
          status: l.status,
          source: l.source,
        }))
      );

      await supabaseAdmin.from('care_alerts').insert(
        state.alerts
          .filter((a) => a.alertType === 'missed_dose' || a.alertType === 'critical_lab')
          .map((a) => ({
            id: a.id,
            patient_id: a.patientId,
            alert_type: a.alertType,
            message: `${a.title}: ${a.message}`,
            is_read: a.isRead,
            created_at: a.createdAt,
          }))
      );

      return { ok: true, detail: 'Seeded initial clinical records into Supabase' };
    }

    // Hydrate in-memory snapshot from live Supabase rows
    const [{ data: dbDocs }, { data: dbMeds }, { data: dbLogs }, { data: dbAlerts }] =
      await Promise.all([
        supabaseAdmin
          .from('vault_documents')
          .select('*')
          .order('recorded_date', { ascending: false }),
        supabaseAdmin.from('medications').select('*'),
        supabaseAdmin.from('adherence_logs').select('*'),
        supabaseAdmin
          .from('care_alerts')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

    const seedDefaults = createInitialClinicalState();

    state.patients = existingPatients.map((row) => {
      const fallback =
        seedDefaults.patients.find((p) => p.id === row.id) ?? seedDefaults.patients[0];
      return {
        ...fallback,
        id: row.id,
        fullName: row.full_name ?? fallback.fullName,
        age: row.age ?? fallback.age,
        preferredLanguage: isValidLanguage(row.preferred_language)
          ? row.preferred_language
          : fallback.preferredLanguage,
        deviceId: row.device_id ?? fallback.deviceId,
        slotTimes: {
          morning: String(row.morning_time || '08:00').slice(0, 5),
          afternoon: String(row.afternoon_time || '13:00').slice(0, 5),
          night: String(row.night_time || '20:00').slice(0, 5),
        },
      };
    });

    if (dbDocs && dbDocs.length > 0) {
      state.documents = dbDocs.map((d) => {
        const meta = (d.extracted_raw ?? {}) as Record<string, string>;
        const fallback = seedDefaults.documents.find((s) => s.id === d.id);
        return {
          id: d.id,
          patientId: d.patient_id,
          docType: d.doc_type,
          title: meta.title || fallback?.title || `${d.doc_type} Record`,
          fileName: meta.fileName || String(d.file_path).split('/').pop() || 'document',
          recordedDate: d.recorded_date,
          doctorOrLab: meta.doctorOrLab || fallback?.doctorOrLab || 'Health Vault',
          summaryEn: d.plain_summary_en || '',
          summaryLocal: d.plain_summary_local || '',
          flaggedMarkers: Array.isArray(d.flagged_markers) ? d.flagged_markers : [],
          isVerified: Boolean(d.is_verified),
        };
      });
    }

    if (dbMeds && dbMeds.length > 0) {
      state.medications = dbMeds.map((m) => {
        const fallback = seedDefaults.medications.find((s) => s.id === m.id);
        return {
          id: m.id,
          patientId: m.patient_id,
          documentId: m.document_id ?? '',
          name: m.name,
          dosage: m.dosage,
          slot: isValidSlot(m.slot) ? m.slot : 'morning',
          mealTiming: m.meal_timing ?? 'after_food',
          durationDays: m.duration_days ?? 30,
          purposeSimple: fallback?.purposeSimple || 'Daily prescribed therapy',
          isActive: Boolean(m.is_active),
        };
      });
    }

    if (dbLogs && dbLogs.length > 0) {
      state.adherenceLogs = dbLogs.map((l) => ({
        id: l.id,
        patientId: l.patient_id,
        doseDate: l.dose_date,
        slot: isValidSlot(l.slot) ? l.slot : 'morning',
        scheduledTime: String(l.scheduled_at || '').slice(11, 16) || '08:00',
        takenAt: l.taken_at,
        status: l.status,
        source: l.source ?? 'scheduled',
      }));
    }

    if (dbAlerts && dbAlerts.length > 0) {
      state.alerts = dbAlerts.map((a) => {
        const rawMsg = String(a.message || '');
        const colonIdx = rawMsg.indexOf(': ');
        const title =
          colonIdx > 0 && colonIdx < 60
            ? rawMsg.slice(0, colonIdx)
            : a.alert_type === 'critical_lab'
            ? 'Lab Marker Alert'
            : 'Care Alert';
        const message = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(colonIdx + 2) : rawMsg;
        return {
          id: a.id,
          patientId: a.patient_id,
          alertType: a.alert_type,
          title,
          message,
          createdAt: a.created_at,
          isRead: Boolean(a.is_read),
        };
      });
    }

    if (!state.biomarkerTrends[SEED_PATIENT_IDS.lakshmi]) {
      state.biomarkerTrends = seedDefaults.biomarkerTrends;
      state.weeklyAdherence = seedDefaults.weeklyAdherence;
    }

    return { ok: true, detail: `Hydrated ${state.patients.length} patients from Supabase` };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : 'Supabase sync failed' };
  }
}

export async function syncExternalSupabaseUpdates(): Promise<void> {
  if (!supabaseAdmin) return;
  try {
    const [{ data: dbLogs, error: lErr }, { data: dbAlerts, error: aErr }] = await Promise.all([
      supabaseAdmin.from('adherence_logs').select('*'),
      supabaseAdmin
        .from('care_alerts')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    let changed = false;

    if (!lErr && dbLogs) {
      const mappedLogs: AdherenceLog[] = dbLogs.map((l) => {
        const patient = state.patients.find((p) => p.id === l.patient_id);
        const slot: DoseSlot = isValidSlot(l.slot) ? l.slot : 'morning';
        return {
          id: l.id,
          patientId: l.patient_id,
          doseDate: l.dose_date,
          slot,
          scheduledTime:
            String(l.scheduled_at || '').slice(11, 16) ||
            patient?.slotTimes[slot] ||
            '08:00',
          takenAt: l.taken_at,
          status: l.status,
          source: l.source ?? 'scheduled',
        };
      });

      const prevSig = JSON.stringify(state.adherenceLogs);
      const nextSig = JSON.stringify(mappedLogs);
      if (prevSig !== nextSig) {
        state.adherenceLogs = mappedLogs;
        changed = true;
      }
    }

    if (!aErr && dbAlerts && dbAlerts.length > 0) {
      const localDraftAlerts = state.alerts.filter(
        (a) => a.alertType === 'verification_needed'
      );
      const mappedAlerts: CareAlert[] = dbAlerts.map((a) => {
        const rawMsg = String(a.message || '');
        const colonIdx = rawMsg.indexOf(': ');
        const title =
          colonIdx > 0 && colonIdx < 60
            ? rawMsg.slice(0, colonIdx)
            : a.alert_type === 'critical_lab'
            ? 'Lab Marker Alert'
            : 'Care Alert';
        const message = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(colonIdx + 2) : rawMsg;
        return {
          id: a.id,
          patientId: a.patient_id,
          alertType: a.alert_type,
          title,
          message,
          createdAt: a.created_at,
          isRead: Boolean(a.is_read),
        };
      });
      const mergedAlerts = [...localDraftAlerts, ...mappedAlerts];
      if (JSON.stringify(state.alerts) !== JSON.stringify(mergedAlerts)) {
        state.alerts = mergedAlerts;
        changed = true;
      }
    }

    if (changed) {
      broadcastUpdate('state_sync', state);
    }
  } catch {
    // Non-fatal sync tick
  }
}

export function startRealtimeSync(): void {
  if (!supabaseAdmin) return;
  supabaseAdmin
    .channel('pillbox-live-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'adherence_logs' },
      () => {
        void syncExternalSupabaseUpdates();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'care_alerts' },
      () => {
        void syncExternalSupabaseUpdates();
      }
    )
    .subscribe();

  setInterval(() => {
    void syncExternalSupabaseUpdates();
  }, 3000);
}

let bootPromise: Promise<{ ok: boolean; detail: string }> | null = null;
let bootStatus: { ok: boolean; detail: string } = { ok: false, detail: 'Initializing' };

export async function ensureInitialized(): Promise<{ ok: boolean; detail: string }> {
  if (!bootPromise) {
    bootPromise = initAndSyncSupabase().then((res) => {
      bootStatus = res;
      return res;
    });
  }
  return bootPromise;
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Ensure Supabase state is hydrated on serverless cold starts
  app.use('/api', async (_req, _res, next) => {
    await ensureInitialized();
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(geminiClient),
      sarvamConfigured: Boolean(process.env.SARVAM_API_KEY),
      supabaseConfigured: Boolean(supabaseAdmin),
      supabaseUrlNote: normalizedSupa.note ?? null,
      supabaseBoot: bootStatus,
    });
  });

  // Live diagnostics endpoint testing Supabase DB, Supabase Storage, and Sarvam AI TTS
  app.get('/api/diagnostics', async (_req, res) => {
    const report: Record<string, unknown> = {
      geminiConfigured: Boolean(geminiClient),
      sarvamConfigured: Boolean(process.env.SARVAM_API_KEY),
      supabaseConfigured: Boolean(supabaseAdmin),
      supabaseUrlNote: normalizedSupa.note ?? null,
    };

    if (supabaseAdmin) {
      const [{ count, error: dbErr }, { data: buckets, error: stErr }] = await Promise.all([
        supabaseAdmin.from('patients').select('*', { count: 'exact', head: true }),
        supabaseAdmin.storage.listBuckets(),
      ]);
      report.supabaseDb = dbErr
        ? { ok: false, error: dbErr.message }
        : { ok: true, patientRows: count };
      report.supabaseStorage = stErr
        ? { ok: false, error: stErr.message }
        : {
            ok: true,
            healthVaultBucketExists: Boolean(buckets?.some((b) => b.name === 'health-vault')),
          };
    }

    if (process.env.SARVAM_API_KEY) {
      try {
        const ttsRes = await fetch('https://api.sarvam.ai/text-to-speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-subscription-key': process.env.SARVAM_API_KEY,
          },
          body: JSON.stringify({
            text: 'ನಮಸ್ಕಾರ, ಇದು ಹೆಲ್ತ್ ಮಿತ್ರ ಪರೀಕ್ಷೆ.',
            language_code: 'kn-IN',
            model: 'bulbul:v3',
            speaker: 'priya',
          }),
        });
        const ttsBody = await ttsRes.json();
        report.sarvamTts = ttsRes.ok
          ? { ok: true, audioReceived: Boolean(ttsBody.audios?.[0]) }
          : { ok: false, status: ttsRes.status, error: ttsBody };
      } catch (err) {
        report.sarvamTts = { ok: false, error: err instanceof Error ? err.message : 'Request failed' };
      }
    }

    res.json(report);
  });

  // Full clinical workspace bootstrap
  app.get('/api/state', async (_req, res) => {
    if (process.env.VERCEL && supabaseAdmin) {
      await syncExternalSupabaseUpdates();
    }
    res.json(state);
  });

  // SSE stream for real-time updates on persistent Node servers
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(`event: connected\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);

    if (process.env.VERCEL) {
      res.end();
      return;
    }

    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Update patient preferred language
  app.patch('/api/patients/:patientId/language', async (req, res) => {
    const { patientId } = req.params;
    const { language } = req.body ?? {};
    if (!isValidLanguage(language)) {
      res.status(400).json({ error: 'Invalid language code. Expected kn, hi, or en.' });
      return;
    }
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    patient.preferredLanguage = language;

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('patients')
        .update({ preferred_language: language })
        .eq('id', patientId);
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, patient });
  });

  // Create a new monitored patient profile
  app.post('/api/patients', async (req, res) => {
    const {
      fullName,
      age,
      gender,
      conditionSummary,
      preferredLanguage,
      caregiverName,
      caregiverRelation,
      attendingDoctor,
    } = req.body ?? {};

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Patient full name is required.' });
      return;
    }

    const lang: LanguageCode = isValidLanguage(preferredLanguage) ? preferredLanguage : 'kn';
    const id = crypto.randomUUID();
    const deviceNum = String(state.patients.length + 1).padStart(3, '0');
    const deviceId = `pillbox-${deviceNum}`;
    const today = new Date().toISOString().slice(0, 10);

    const newPatient = {
      id,
      fullName: fullName.trim(),
      age: Number(age) > 0 ? Number(age) : 65,
      gender: String(gender || 'Female'),
      conditionSummary: String(conditionSummary || 'Post-Discharge Recovery'),
      preferredLanguage: lang,
      avatarUrl:
        String(gender).toLowerCase() === 'male'
          ? '/src/assets/images/patient_ramesh_avatar_1795849523946.jpg'
          : '/src/assets/images/patient_lakshmi_avatar_1795849523015.jpg',
      attendingDoctor: String(attendingDoctor || 'Dr. Priya Sharma, MD'),
      attendingHospital: 'St. Mary Heart Institute, Bengaluru',
      doctorAvatarUrl: '/src/assets/images/doctor_meera_avatar_1795849523787.jpg',
      caregiverName: String(caregiverName || 'Family Caregiver'),
      caregiverRelation: String(caregiverRelation || 'Family'),
      deviceId,
      lastDischargeDate: today,
      slotTimes: {
        morning: '08:00',
        afternoon: '13:00',
        night: '20:00',
      },
    };

    state.patients.push(newPatient);
    state.biomarkerTrends[id] = [
      { month: 'Sep', hba1c: 7.4, systolicBp: 138, ldl: 130 },
      { month: 'Oct', hba1c: 7.2, systolicBp: 134, ldl: 124 },
      { month: 'Nov', hba1c: 7.0, systolicBp: 130, ldl: 118 },
    ];
    state.weeklyAdherence[id] = [
      { day: 'Mon', rate: 100 },
      { day: 'Tue', rate: 100 },
      { day: 'Wed', rate: 100 },
      { day: 'Thu', rate: 100 },
      { day: 'Fri', rate: 100 },
      { day: 'Sat', rate: 100 },
      { day: 'Sun', rate: 100 },
    ];

    if (supabaseAdmin) {
      const dummyHash = crypto.createHash('sha256').update('demo-device-secret').digest('hex');
      await supabaseAdmin.from('patients').insert({
        id: newPatient.id,
        full_name: newPatient.fullName,
        age: newPatient.age,
        preferred_language: newPatient.preferredLanguage,
        device_id: newPatient.deviceId,
        device_secret_hash: dummyHash,
        morning_time: '08:00:00',
        afternoon_time: '13:00:00',
        night_time: '20:00:00',
        grace_minutes: 45,
      });
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, patient: newPatient });
  });

  // Update patient daily compartment reminder times
  app.patch('/api/patients/:patientId/schedule', async (req, res) => {
    const { patientId } = req.params;
    const { morning, afternoon, night } = req.body ?? {};
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      (morning && !timeRegex.test(morning)) ||
      (afternoon && !timeRegex.test(afternoon)) ||
      (night && !timeRegex.test(night))
    ) {
      res.status(400).json({ error: 'Times must be in HH:MM 24-hour format.' });
      return;
    }

    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }

    if (morning) patient.slotTimes.morning = morning;
    if (afternoon) patient.slotTimes.afternoon = afternoon;
    if (night) patient.slotTimes.night = night;

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('patients')
        .update({
          morning_time: `${patient.slotTimes.morning}:00`,
          afternoon_time: `${patient.slotTimes.afternoon}:00`,
          night_time: `${patient.slotTimes.night}:00`,
        })
        .eq('id', patientId);
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, patient });
  });

  // Direct vernacular Text-to-Speech for reading Health Vault summaries aloud
  app.post('/api/voice/tts', async (req, res) => {
    const { text, language } = req.body ?? {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text is required.' });
      return;
    }
    const lang: LanguageCode = isValidLanguage(language) ? language : 'kn';
    const sarvamKey = process.env.SARVAM_API_KEY;

    if (sarvamKey) {
      try {
        const ttsRes = await fetch('https://api.sarvam.ai/text-to-speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-subscription-key': sarvamKey,
          },
          body: JSON.stringify({
            text: text.slice(0, 2400),
            language_code: SARVAM_LANG_MAP[lang],
            model: 'bulbul:v3',
            speaker: 'priya',
          }),
        });
        if (ttsRes.ok) {
          const ttsJson = (await ttsRes.json()) as { audios?: string[] };
          if (ttsJson.audios?.[0]) {
            res.json({
              audioBase64: ttsJson.audios[0],
              audioMimeType: 'audio/wav',
              engine: 'Sarvam AI (Bulbul v3)',
            });
            return;
          }
        }
      } catch {
        // Fallback to Gemini TTS
      }
    }

    if (geminiClient) {
      try {
        const ttsResponse = await geminiClient.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: text.slice(0, 2400),
                  speechMetadata: { style: 'Warm, clear healthcare companion' },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          },
        });
        const audioData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) {
          res.json({
            audioBase64: audioData,
            audioMimeType: 'audio/wav',
            engine: 'Gemini Audio',
          });
          return;
        }
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'TTS failed' });
        return;
      }
    }

    res.status(503).json({ error: 'No speech synthesis service configured.' });
  });

  // Parse uploaded prescription or lab report using Gemini multimodal + persist to Supabase
  app.post('/api/records/parse', async (req, res) => {
    if (!geminiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { patientId, docType, fileName, base64Data, mimeType, targetLanguage } = req.body ?? {};
    if (!patientId || !base64Data || !mimeType) {
      res.status(400).json({ error: 'patientId, base64Data, and mimeType are required.' });
      return;
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedMimes.includes(mimeType)) {
      res.status(400).json({ error: 'Unsupported file format. Upload a PNG, JPEG, WEBP, or PDF.' });
      return;
    }

    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }

    const lang: LanguageCode = isValidLanguage(targetLanguage)
      ? targetLanguage
      : patient.preferredLanguage;

    const cleanDocType =
      docType === 'prescription' || docType === 'lab_report' || docType === 'discharge_summary'
        ? docType
        : 'prescription';

    try {
      const prompt = `You are a careful clinical assistant helping elderly non-English-speaking patients and their family caregivers.
Analyze the attached medical document (${cleanDocType}).
1. Write a clear, reassuring plain-language summary in English (2-3 sentences).
2. Write the same reassuring plain-language summary in ${LANGUAGE_LABELS[lang]} at a 6th-grade reading level so an elderly patient understands it easily.
3. Extract any lab biomarkers with their value, normal reference range, status ("normal", "borderline", or "high"), and simple 1-sentence explanations in both English and ${LANGUAGE_LABELS[lang]}.
4. Extract every medication mentioned. If a medicine is prescribed twice daily (like 1-0-1) or thrice daily (1-1-1), emit separate entries for each slot ("morning", "afternoon", "night"). Specify meal timing ("before_food", "after_food", or "anytime") and simple purpose.`;

      const response = await generateWithFallback({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: String(base64Data) } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              doctorOrLab: { type: Type.STRING },
              summaryEn: { type: Type.STRING },
              summaryLocal: { type: Type.STRING },
              flaggedMarkers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    value: { type: Type.STRING },
                    referenceRange: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ['normal', 'borderline', 'high'] },
                    simpleMeaningEn: { type: Type.STRING },
                    simpleMeaningLocal: { type: Type.STRING },
                  },
                },
              },
              medications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    dosage: { type: Type.STRING },
                    slot: { type: Type.STRING, enum: ['morning', 'afternoon', 'night'] },
                    mealTiming: {
                      type: Type.STRING,
                      enum: ['before_food', 'after_food', 'anytime'],
                    },
                    durationDays: { type: Type.INTEGER },
                    purposeSimple: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const docId = crypto.randomUUID();
      const today = new Date().toISOString().slice(0, 10);
      const safeName = String(fileName || 'uploaded_record').replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${patientId}/${Date.now()}_${safeName}`;

      // Upload raw file to Supabase Storage bucket `health-vault`
      if (supabaseAdmin) {
        const fileBytes = Buffer.from(String(base64Data), 'base64');
        await supabaseAdmin.storage
          .from('health-vault')
          .upload(storagePath, fileBytes, { contentType: mimeType, upsert: true });
      }

      const newDoc: VaultDocument = {
        id: docId,
        patientId,
        docType: cleanDocType,
        title: parsed.title || `${cleanDocType.replace('_', ' ')} Upload`,
        fileName: safeName,
        recordedDate: today,
        doctorOrLab: parsed.doctorOrLab || 'Uploaded Record',
        summaryEn: parsed.summaryEn || 'Document parsed and ready for caregiver review.',
        summaryLocal: parsed.summaryLocal || parsed.summaryEn || '',
        flaggedMarkers: Array.isArray(parsed.flaggedMarkers) ? parsed.flaggedMarkers : [],
        isVerified: false,
        previewDataUrl: mimeType.startsWith('image/') ? `data:${mimeType};base64,${base64Data}` : undefined,
      };

      const draftMeds: Medication[] = (Array.isArray(parsed.medications) ? parsed.medications : []).map(
        (m: Record<string, unknown>) => ({
          id: crypto.randomUUID(),
          patientId,
          documentId: docId,
          name: String(m.name || 'Medication'),
          dosage: String(m.dosage || '1 tablet'),
          slot: isValidSlot(m.slot) ? m.slot : 'morning',
          mealTiming:
            m.mealTiming === 'before_food' || m.mealTiming === 'after_food' || m.mealTiming === 'anytime'
              ? m.mealTiming
              : 'after_food',
          durationDays: Number(m.durationDays) || 30,
          purposeSimple: String(m.purposeSimple || 'Daily prescribed therapy'),
          isActive: false,
        })
      );

      if (supabaseAdmin) {
        await supabaseAdmin.from('vault_documents').insert({
          id: newDoc.id,
          patient_id: patientId,
          doc_type: newDoc.docType,
          file_path: storagePath,
          plain_summary_en: newDoc.summaryEn,
          plain_summary_local: newDoc.summaryLocal,
          flagged_markers: newDoc.flaggedMarkers,
          extracted_raw: {
            title: newDoc.title,
            doctorOrLab: newDoc.doctorOrLab,
            fileName: newDoc.fileName,
          },
          is_verified: false,
          recorded_date: today,
        });

        if (draftMeds.length > 0) {
          await supabaseAdmin.from('medications').insert(
            draftMeds.map((m) => ({
              id: m.id,
              patient_id: m.patientId,
              document_id: m.documentId,
              name: m.name,
              dosage: m.dosage,
              slot: m.slot,
              meal_timing: m.mealTiming,
              duration_days: m.durationDays,
              is_active: false,
            }))
          );
        }
      }

      state.documents.unshift(newDoc);
      state.medications.push(...draftMeds);

      state.alerts.unshift({
        id: crypto.randomUUID(),
        patientId,
        alertType: 'verification_needed',
        title: 'Review Extracted Record Before Pillbox Sync',
        message: `${newDoc.title} extracted ${draftMeds.length} medication slot(s). Confirm schedule to sync with ${patient.deviceId}.`,
        createdAt: new Date().toISOString(),
        isRead: false,
      });

      broadcastUpdate('state_sync', state);
      res.json({ document: newDoc, medications: draftMeds });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to parse document';
      res.status(500).json({ error: msg });
    }
  });

  // Human-in-the-loop Caregiver Verification: activates medications & syncs Supabase + schedule
  app.post('/api/records/:docId/verify', async (req, res) => {
    const { docId } = req.params;
    const { medications: editedMeds } = req.body ?? {};

    const doc = state.documents.find((d) => d.id === docId);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    doc.isVerified = true;

    const confirmedMeds: Medication[] = [];
    if (Array.isArray(editedMeds)) {
      state.medications = state.medications.filter((m) => m.documentId !== docId);
      for (const m of editedMeds) {
        if (!m?.name) continue;
        const med: Medication = {
          id: crypto.randomUUID(),
          patientId: doc.patientId,
          documentId: docId,
          name: String(m.name),
          dosage: String(m.dosage || '1 tablet'),
          slot: isValidSlot(m.slot) ? m.slot : 'morning',
          mealTiming:
            m.mealTiming === 'before_food' || m.mealTiming === 'after_food' || m.mealTiming === 'anytime'
              ? m.mealTiming
              : 'after_food',
          durationDays: Number(m.durationDays) || 30,
          purposeSimple: String(m.purposeSimple || 'Prescribed medication'),
          isActive: true,
        };
        confirmedMeds.push(med);
        state.medications.push(med);
      }
    } else {
      for (const m of state.medications) {
        if (m.documentId === docId) {
          m.isActive = true;
          confirmedMeds.push(m);
        }
      }
    }

    if (supabaseAdmin) {
      await supabaseAdmin.from('vault_documents').update({ is_verified: true }).eq('id', docId);
      await supabaseAdmin.from('medications').delete().eq('document_id', docId);
      if (confirmedMeds.length > 0) {
        await supabaseAdmin.from('medications').insert(
          confirmedMeds.map((m) => ({
            id: m.id,
            patient_id: m.patientId,
            document_id: m.documentId,
            name: m.name,
            dosage: m.dosage,
            slot: m.slot,
            meal_timing: m.mealTiming,
            duration_days: m.durationDays,
            is_active: true,
          }))
        );
      }
    }

    const patient = state.patients.find((p) => p.id === doc.patientId);
    const today = new Date().toISOString().slice(0, 10);
    if (patient) {
      const activeSlots = new Set(
        state.medications.filter((m) => m.patientId === patient.id && m.isActive).map((m) => m.slot)
      );
      for (const slot of activeSlots) {
        const exists = state.adherenceLogs.some(
          (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
        );
        if (!exists) {
          const newLog: AdherenceLog = {
            id: crypto.randomUUID(),
            patientId: patient.id,
            doseDate: today,
            slot,
            scheduledTime: patient.slotTimes[slot],
            takenAt: null,
            status: 'pending',
            source: 'scheduled',
          };
          state.adherenceLogs.push(newLog);

          if (supabaseAdmin) {
            await supabaseAdmin.from('adherence_logs').upsert(
              {
                id: newLog.id,
                patient_id: patient.id,
                dose_date: today,
                slot,
                scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
                status: 'pending',
                source: 'scheduled',
              },
              { onConflict: 'patient_id,dose_date,slot', ignoreDuplicates: true }
            );
          }
        }
      }
    }

    for (const alert of state.alerts) {
      if (alert.patientId === doc.patientId && alert.alertType === 'verification_needed') {
        alert.isRead = true;
      }
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, document: doc });
  });

  // Vernacular Voice Care Companion (Sarvam AI STT/TTS + Gemini Grounded Reasoning)
  app.post('/api/voice/ask', async (req, res) => {
    if (!geminiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { patientId, language, textQuery, audioBase64, audioMimeType } = req.body ?? {};
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }

    const lang: LanguageCode = isValidLanguage(language) ? language : patient.preferredLanguage;
    let transcript = String(textQuery || '').trim();
    let engineLabel = 'Gemini Multimodal';

    try {
      // Step 1: Speech-to-Text (Sarvam saaras:v4 primary, Gemini fallback)
      if (audioBase64 && !transcript) {
        const sarvamKey = process.env.SARVAM_API_KEY;
        if (sarvamKey) {
          const audioBuffer = Buffer.from(String(audioBase64), 'base64');
          const form = new FormData();
          form.append(
            'file',
            new Blob([audioBuffer], { type: audioMimeType || 'audio/webm' }),
            'voice.webm'
          );
          form.append('model', 'saaras:v4');
          form.append('mode', 'transcribe');
          form.append('language_code', SARVAM_LANG_MAP[lang]);

          const sttRes = await fetch('https://api.sarvam.ai/speech-to-text', {
            method: 'POST',
            headers: { 'api-subscription-key': sarvamKey },
            body: form,
          });
          if (sttRes.ok) {
            const sttData = (await sttRes.json()) as { transcript?: string };
            transcript = (sttData.transcript || '').trim();
            if (transcript) engineLabel = 'Sarvam AI (Saaras + Bulbul)';
          } else {
            console.warn('Sarvam STT status:', sttRes.status, await sttRes.text());
          }
        }

        if (!transcript) {
          const sttResponse = await geminiClient.models.generateContent({
            model: 'gemini-3.5-transcribe',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: String(audioMimeType || 'audio/webm'),
                    data: String(audioBase64),
                  },
                },
                {
                  text: `Transcribe this spoken patient question accurately. Expected language is ${LANGUAGE_LABELS[lang]}. Return only the transcript text.`,
                },
              ],
            },
          });
          transcript = (sttResponse.text ?? '').trim();
        }
      }

      if (!transcript) {
        res.status(400).json({ error: 'Could not hear a question. Please speak or type your question.' });
        return;
      }

      // Step 2: Gather grounded clinical context for the patient
      const activeMeds = state.medications.filter((m) => m.patientId === patient.id && m.isActive);
      const recentDocs = state.documents.filter((d) => d.patientId === patient.id).slice(0, 4);
      const today = new Date().toISOString().slice(0, 10);
      const todayLogs = state.adherenceLogs.filter((l) => l.patientId === patient.id && l.doseDate === today);

      const groundingPrompt = `You are Health Mithra, a warm, calm, trustworthy health companion speaking directly to an elderly patient (${patient.fullName}, age ${patient.age}) or their family caregiver.
Respond ONLY in ${LANGUAGE_LABELS[lang]}.
Keep your answer concise (2 to 4 short, clear spoken sentences), warm, and free of medical jargon or markdown formatting.
STRICT GROUNDING RULE: Base your answer strictly on the patient's verified medications, today's pillbox status, and lab summaries provided below.
SAFETY RULE: Never diagnose new conditions or recommend changing doses on your own. If the user asks about chest pain, dizziness, severe symptoms, or changing doses, warmly advise contacting ${patient.attendingDoctor} at ${patient.attendingHospital} right away.

Active Medications:
${JSON.stringify(activeMeds.map((m) => ({ name: m.name, dosage: m.dosage, slot: m.slot, mealTiming: m.mealTiming, purpose: m.purposeSimple })))}

Today's Smart Pillbox Status:
${JSON.stringify(todayLogs.map((l) => ({ slot: l.slot, scheduledTime: l.scheduledTime, status: l.status, takenAt: l.takenAt })))}

Recent Health Vault Summaries:
${JSON.stringify(recentDocs.map((d) => ({ date: d.recordedDate, type: d.docType, summary: d.summaryEn, markers: d.flaggedMarkers })))}

Patient Question: "${transcript}"`;

      const answerResponse = await generateWithFallback({
        model: 'gemini-4-hydrogen',
        contents: groundingPrompt,
      });

      const replyText = (answerResponse.text ?? '').trim();

      // Step 3: Text-to-Speech (Sarvam Bulbul v3 primary, Gemini TTS fallback)
      let replyAudioBase64: string | null = null;
      let replyAudioMime: string | null = null;

      const sarvamKey = process.env.SARVAM_API_KEY;
      if (sarvamKey && replyText) {
        try {
          const ttsRes = await fetch('https://api.sarvam.ai/text-to-speech', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'api-subscription-key': sarvamKey,
            },
            body: JSON.stringify({
              text: replyText.slice(0, 2400),
              language_code: SARVAM_LANG_MAP[lang],
              model: 'bulbul:v3',
              speaker: 'priya',
            }),
          });
          if (ttsRes.ok) {
            const ttsJson = (await ttsRes.json()) as { audios?: string[] };
            if (ttsJson.audios?.[0]) {
              replyAudioBase64 = ttsJson.audios[0];
              replyAudioMime = 'audio/wav';
              engineLabel = 'Sarvam AI (Bulbul v3) + Gemini';
            }
          } else {
            console.warn('Sarvam TTS status:', ttsRes.status, await ttsRes.text());
          }
        } catch (e) {
          console.warn('Sarvam TTS request error:', e);
        }
      }

      if (!replyAudioBase64 && replyText) {
        try {
          const ttsResponse = await geminiClient.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: replyText,
                    speechMetadata: {
                      style: 'Warm, calm, reassuring healthcare companion speaking clearly to a senior citizen',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          });
          const audioData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (audioData) {
            replyAudioBase64 = audioData;
            replyAudioMime = 'audio/wav';
            engineLabel = 'Gemini Multimodal + Audio';
          }
        } catch {
          // Text reply still succeeds
        }
      }

      res.json({
        transcript,
        replyText,
        audioBase64: replyAudioBase64,
        audioMimeType: replyAudioMime,
        engine: engineLabel,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Voice assistant failed';
      res.status(500).json({ error: msg });
    }
  });

  // ESP32 Hardware Endpoint: Poll today's active schedule
  app.get('/api/device/:deviceId/schedule', (req, res) => {
    if (!verifyDeviceSecret(req.header('x-device-secret'))) {
      res.status(401).json({ error: 'Invalid device secret' });
      return;
    }

    const { deviceId } = req.params;
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: 'Device not registered' });
      return;
    }

    const activeMeds = state.medications.filter((m) => m.patientId === patient.id && m.isActive);
    const activeSlots = [...new Set(activeMeds.map((m) => m.slot))];

    res.json({
      deviceId,
      patientName: patient.fullName,
      date: new Date().toISOString().slice(0, 10),
      times: patient.slotTimes,
      activeSlots,
      medications: activeMeds.map((m) => ({
        name: m.name,
        dosage: m.dosage,
        slot: m.slot,
        mealTiming: m.mealTiming,
      })),
    });
  });

  // ESP32 Hardware Endpoint / Simulator: Reed switch lid-open event
  app.post('/api/device/:deviceId/event', async (req, res) => {
    if (!verifyDeviceSecret(req.header('x-device-secret'))) {
      res.status(401).json({ error: 'Invalid device secret' });
      return;
    }

    const { deviceId } = req.params;
    const { slot, source } = req.body ?? {};
    if (!isValidSlot(slot)) {
      res.status(400).json({ error: 'Invalid slot. Expected morning, afternoon, or night.' });
      return;
    }

    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: 'Device not registered' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const eventSource = source === 'esp32_reed' || source === 'caregiver_manual' ? source : 'simulator';

    let log = state.adherenceLogs.find(
      (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
    );

    if (log) {
      log.status = 'taken';
      log.takenAt = nowIso;
      log.source = eventSource;
    } else {
      log = {
        id: crypto.randomUUID(),
        patientId: patient.id,
        doseDate: today,
        slot,
        scheduledTime: patient.slotTimes[slot],
        takenAt: nowIso,
        status: 'taken',
        source: eventSource,
      };
      state.adherenceLogs.push(log);
    }

    if (supabaseAdmin) {
      await supabaseAdmin.from('adherence_logs').upsert(
        {
          id: log.id,
          patient_id: patient.id,
          dose_date: today,
          slot,
          scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
          taken_at: nowIso,
          status: 'taken',
          source: eventSource,
        },
        { onConflict: 'patient_id,dose_date,slot' }
      );
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, log });
  });

  // Simulate missed-dose window escalation
  app.post('/api/device/:deviceId/simulate-missed', async (req, res) => {
    const { deviceId } = req.params;
    const { slot } = req.body ?? {};
    if (!isValidSlot(slot)) {
      res.status(400).json({ error: 'Invalid slot.' });
      return;
    }
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: 'Device not registered' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    let log = state.adherenceLogs.find(
      (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
    );
    if (log) {
      log.status = 'missed';
      log.takenAt = null;
      log.source = 'simulator';
    } else {
      log = {
        id: crypto.randomUUID(),
        patientId: patient.id,
        doseDate: today,
        slot,
        scheduledTime: patient.slotTimes[slot],
        takenAt: null,
        status: 'missed',
        source: 'simulator',
      };
      state.adherenceLogs.push(log);
    }

    const newAlert: CareAlert = {
      id: crypto.randomUUID(),
      patientId: patient.id,
      alertType: 'missed_dose',
      title: `Missed ${slot.charAt(0).toUpperCase() + slot.slice(1)} Dose Alert`,
      message: `${patient.fullName}'s ${deviceId} (${slot} compartment, scheduled ${patient.slotTimes[slot]}) was not opened within the 45-minute grace window.`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    state.alerts.unshift(newAlert);

    if (supabaseAdmin) {
      await Promise.all([
        supabaseAdmin.from('adherence_logs').upsert(
          {
            id: log.id,
            patient_id: patient.id,
            dose_date: today,
            slot,
            scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
            taken_at: null,
            status: 'missed',
            source: 'simulator',
          },
          { onConflict: 'patient_id,dose_date,slot' }
        ),
        supabaseAdmin.from('care_alerts').insert({
          id: newAlert.id,
          patient_id: patient.id,
          alert_type: 'missed_dose',
          message: `${newAlert.title}: ${newAlert.message}`,
          is_read: false,
        }),
      ]);
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true, log });
  });

  // Acknowledge alert
  app.post('/api/alerts/:alertId/ack', async (req, res) => {
    const { alertId } = req.params;
    const alert = state.alerts.find((a) => a.id === alertId);
    if (!alert) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }
    alert.isRead = true;

    if (supabaseAdmin) {
      await supabaseAdmin.from('care_alerts').update({ is_read: true }).eq('id', alertId);
    }

    broadcastUpdate('state_sync', state);
    res.json({ ok: true });
  });

  return app;
}
