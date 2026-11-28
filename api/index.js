// server/app.ts
import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

// server/store.ts
function todayIso() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
var SEED_PATIENT_IDS = {
  spandana: "11111111-1111-4111-8111-111111111101"
};
var LEGACY_REMOVED_PATIENT_IDS = [
  "11111111-1111-4111-8111-111111111102"
  // Removed Ramesh Kulkarni
];
function createInitialClinicalState() {
  const today = todayIso();
  return {
    patients: [
      {
        id: SEED_PATIENT_IDS.spandana,
        fullName: "SPANDANA N",
        age: 19,
        gender: "Female",
        conditionSummary: "Outpatient Care \xB7 3x Daily Baseline Regimen",
        preferredLanguage: "kn",
        avatarUrl: "/spandana-avatar.svg",
        attendingDoctor: "Dr. Sharada M., MBBS, DGO, MRCOG",
        attendingHospital: "Shripad Hegde Kadave Institute of Medical Sciences, Sirsi",
        doctorAvatarUrl: "/src/assets/images/doctor_meera_avatar_1795849523787.jpg",
        caregiverName: "Kavya N",
        caregiverRelation: "Sister",
        deviceId: "pillbox-001",
        lastDischargeDate: "2026-11-11",
        slotTimes: {
          morning: "08:30",
          afternoon: "13:30",
          night: "20:30"
        }
      }
    ],
    documents: [
      {
        id: "22222222-2222-4222-8222-222222222201",
        patientId: SEED_PATIENT_IDS.spandana,
        docType: "discharge_summary",
        title: "Initial Outpatient Care Plan (Baseline)",
        fileName: "tss_sirsi_opd_note.pdf",
        recordedDate: "2026-11-10",
        doctorOrLab: "Dr. Sharada M. \xB7 Shripad Hegde Kadave Institute, Sirsi",
        hospitalName: "Shripad Hegde Kadave Institute of Medical Sciences, Sirsi",
        registrationNo: "P20261111031",
        patientNameOnDoc: "SPANDANA N",
        patientAgeOnDoc: "19Y",
        summaryEn: "Baseline 3-times-daily wellness plan prior to uploading your latest clinic prescription photo. Upload the prescription photo to automatically replace these starter tablets with your prescribed medicines.",
        summaryLocal: "\u0CB9\u0CCA\u0CB8 \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD \u0CAB\u0CCB\u0C9F\u0CCB \u0C85\u0CAA\u0CCD\u200C\u0CB2\u0CCB\u0CA1\u0CCD \u0CAE\u0CBE\u0CA1\u0CC1\u0CB5 \u0CAE\u0CCA\u0CA6\u0CB2\u0CC1 \u0CA6\u0CBF\u0CA8\u0C95\u0CCD\u0C95\u0CC6 3 \u0CAC\u0CBE\u0CB0\u0CBF \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CC1\u0CB5 \u0CAA\u0CCD\u0CB0\u0CBE\u0CA5\u0CAE\u0CBF\u0C95 \u0CB5\u0CC7\u0CB3\u0CBE\u0CAA\u0C9F\u0CCD\u0C9F\u0CBF \u0C87\u0CB2\u0CCD\u0CB2\u0CBF\u0CA6\u0CC6. \u0CB9\u0CCA\u0CB8 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA8\u0CB5\u0CC0\u0C95\u0CB0\u0CBF\u0CB8\u0CB2\u0CC1 \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD \u0CAB\u0CCB\u0C9F\u0CCB \u0C85\u0CAA\u0CCD\u200C\u0CB2\u0CCB\u0CA1\u0CCD \u0CAE\u0CBE\u0CA1\u0CBF.",
        flaggedMarkers: [],
        isVerified: true
      },
      {
        id: "22222222-2222-4222-8222-222222222202",
        patientId: SEED_PATIENT_IDS.spandana,
        docType: "lab_report",
        title: "Complete Blood Count & Iron Screening",
        fileName: "tss_sirsi_cbc_panel.pdf",
        recordedDate: "2026-11-10",
        doctorOrLab: "TSS Diagnostics & Pathology, Sirsi",
        hospitalName: "Shripad Hegde Kadave Institute of Medical Sciences, Sirsi",
        registrationNo: "P20261111031",
        patientNameOnDoc: "SPANDANA N",
        patientAgeOnDoc: "19Y",
        summaryEn: "Hemoglobin is mildly below normal at 10.1 g/dL and serum ferritin is borderline low at 14.0 ng/mL, indicating mild iron-deficiency anemia. Platelet count and WBC count are normal.",
        summaryLocal: "\u0CB9\u0CBF\u0CAE\u0CCB\u0C97\u0CCD\u0CB2\u0CCB\u0CAC\u0CBF\u0CA8\u0CCD 10.1 g/dL \u0C87\u0CA6\u0CCD\u0CA6\u0CC1 \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C95\u0CA1\u0CBF\u0CAE\u0CC6\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CAB\u0CC6\u0CB0\u0CBF\u0C9F\u0CBF\u0CA8\u0CCD \u0C95\u0CC2\u0CA1 \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C95\u0CA1\u0CBF\u0CAE\u0CC6 \u0C87\u0CA6\u0CC6. \u0CAA\u0CCD\u0CB2\u0CC7\u0C9F\u0CCD\u200C\u0CB2\u0CC6\u0C9F\u0CCD \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CAC\u0CBF\u0CB3\u0CBF \u0CB0\u0C95\u0CCD\u0CA4 \u0C95\u0CA3\u0C97\u0CB3 \u0CAA\u0CCD\u0CB0\u0CAE\u0CBE\u0CA3 \u0CB8\u0CB9\u0C9C\u0CB5\u0CBE\u0C97\u0CBF\u0CA6\u0CC6.",
        flaggedMarkers: [
          {
            name: "Hemoglobin (Hb)",
            value: "10.1 g/dL",
            referenceRange: "12.0 - 15.5 g/dL",
            status: "borderline",
            simpleMeaningEn: "Mildly low hemoglobin; regular iron supplementation helps restore levels.",
            simpleMeaningLocal: "\u0CB9\u0CBF\u0CAE\u0CCB\u0C97\u0CCD\u0CB2\u0CCB\u0CAC\u0CBF\u0CA8\u0CCD \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C95\u0CA1\u0CBF\u0CAE\u0CC6\u0CAF\u0CBF\u0CA6\u0CC6; \u0CA8\u0CBF\u0CAF\u0CAE\u0CBF\u0CA4 \u0C95\u0CAC\u0CCD\u0CAC\u0CBF\u0CA3\u0CBE\u0C82\u0CB6\u0CA6 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6 \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CC1\u0CB5\u0CC1\u0CA6\u0CB0\u0CBF\u0C82\u0CA6 \u0CB8\u0CC1\u0CA7\u0CBE\u0CB0\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6."
          },
          {
            name: "Serum Ferritin",
            value: "14.0 ng/mL",
            referenceRange: "15.0 - 150.0 ng/mL",
            status: "borderline",
            simpleMeaningEn: "Iron stores are slightly low; take prescribed evening iron tablet consistently.",
            simpleMeaningLocal: "\u0CA6\u0CC7\u0CB9\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF \u0C95\u0CAC\u0CCD\u0CAC\u0CBF\u0CA3\u0CBE\u0C82\u0CB6\u0CA6 \u0CB8\u0C82\u0C97\u0CCD\u0CB0\u0CB9 \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C95\u0CA1\u0CBF\u0CAE\u0CC6\u0CAF\u0CBF\u0CA6\u0CC6; \u0CB0\u0CBE\u0CA4\u0CCD\u0CB0\u0CBF \u0CA8\u0CBF\u0CAF\u0CAE\u0CBF\u0CA4\u0CB5\u0CBE\u0C97\u0CBF \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6 \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CBF."
          },
          {
            name: "Platelet Count",
            value: "2.45 Lakh/cumm",
            referenceRange: "1.50 - 4.10 Lakh/cumm",
            status: "normal",
            simpleMeaningEn: "Platelet count is completely within the healthy normal range.",
            simpleMeaningLocal: "\u0CAA\u0CCD\u0CB2\u0CC7\u0C9F\u0CCD\u200C\u0CB2\u0CC6\u0C9F\u0CCD \u0CAA\u0CCD\u0CB0\u0CAE\u0CBE\u0CA3 \u0CB8\u0C82\u0CAA\u0CC2\u0CB0\u0CCD\u0CA3\u0CB5\u0CBE\u0C97\u0CBF \u0CB8\u0CB9\u0C9C\u0CB5\u0CBE\u0C97\u0CBF\u0CA6\u0CC6."
          }
        ],
        isVerified: true
      }
    ],
    medications: [
      {
        id: "33333333-3333-4333-8333-333333333301",
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: "22222222-2222-4222-8222-222222222201",
        name: "Tab. Folic Acid 5 mg",
        dosage: "1 tablet",
        slot: "morning",
        mealTiming: "after_food",
        durationDays: 30,
        purposeSimple: "Morning nutritional & blood support",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333302",
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: "22222222-2222-4222-8222-222222222201",
        name: "Tab. Vitamin B-Complex",
        dosage: "1 tablet",
        slot: "afternoon",
        mealTiming: "after_food",
        durationDays: 30,
        purposeSimple: "Afternoon energy & metabolic support",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333303",
        patientId: SEED_PATIENT_IDS.spandana,
        documentId: "22222222-2222-4222-8222-222222222201",
        name: "Tab. Calcium + Vitamin D3",
        dosage: "1 tablet",
        slot: "night",
        mealTiming: "after_food",
        durationDays: 30,
        purposeSimple: "Night bone & mineral support",
        isActive: true
      }
    ],
    adherenceLogs: [
      {
        id: "44444444-4444-4444-8444-444444444401",
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: "morning",
        scheduledTime: "08:30",
        takenAt: null,
        status: "pending",
        source: "scheduled"
      },
      {
        id: "44444444-4444-4444-8444-444444444402",
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: "afternoon",
        scheduledTime: "13:30",
        takenAt: null,
        status: "pending",
        source: "scheduled"
      },
      {
        id: "44444444-4444-4444-8444-444444444403",
        patientId: SEED_PATIENT_IDS.spandana,
        doseDate: today,
        slot: "night",
        scheduledTime: "20:30",
        takenAt: null,
        status: "pending",
        source: "scheduled"
      }
    ],
    alerts: [
      {
        id: "55555555-5555-4555-8555-555555555501",
        patientId: SEED_PATIENT_IDS.spandana,
        alertType: "critical_lab",
        title: "Hemoglobin Below Target (10.1 g/dL)",
        message: "Baseline CBC recorded mild iron deficiency. Upload your clinic prescription photo to update today\u2019s medicines.",
        createdAt: "2026-11-11T10:30:00+05:30",
        isRead: false
      }
    ],
    biomarkerTrends: {
      [SEED_PATIENT_IDS.spandana]: [
        { month: "Aug", hba1c: 9.4, systolicBp: 112, ldl: 82 },
        { month: "Sep", hba1c: 9.7, systolicBp: 114, ldl: 84 },
        { month: "Oct", hba1c: 9.9, systolicBp: 114, ldl: 85 },
        { month: "Nov", hba1c: 10.1, systolicBp: 116, ldl: 86 }
      ]
    },
    weeklyAdherence: {
      [SEED_PATIENT_IDS.spandana]: [
        { day: "Mon", rate: 100 },
        { day: "Tue", rate: 100 },
        { day: "Wed", rate: 100 },
        { day: "Thu", rate: 100 },
        { day: "Fri", rate: 100 },
        { day: "Sat", rate: 100 },
        { day: "Sun", rate: 100 }
      ]
    }
  };
}

// server/app.ts
dotenv.config();
var state = createInitialClinicalState();
var geminiClient = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } }
}) : null;
function normalizeSupabaseUrl(raw) {
  if (!raw) return { url: null };
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const dashboardMatch = parsed.pathname.match(/\/project\/([a-z0-9]+)/i);
    if (parsed.hostname === "supabase.com" && dashboardMatch) {
      return {
        url: `https://${dashboardMatch[1]}.supabase.co`,
        note: "Normalized dashboard URL to Project API URL"
      };
    }
    if (parsed.pathname && parsed.pathname !== "/") {
      return {
        url: parsed.origin,
        note: "Stripped extra path from SUPABASE_URL"
      };
    }
    return { url: parsed.origin };
  } catch {
    return { url: trimmed };
  }
}
var normalizedSupa = normalizeSupabaseUrl(process.env.SUPABASE_URL);
var supabaseAdmin = normalizedSupa.url && process.env.SUPABASE_SERVICE_ROLE_KEY ? createClient(normalizedSupa.url, process.env.SUPABASE_SERVICE_ROLE_KEY.trim()) : null;
async function generateWithFallback(params) {
  if (!geminiClient) throw new Error("Gemini client not initialized");
  const modelsToTry = [params.model, "gemini-3.1-flash-lite"];
  let lastErr;
  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await geminiClient.models.generateContent({ ...params, model });
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes("503") && !msg.includes("UNAVAILABLE") && !msg.includes("429")) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}
var sseClients = /* @__PURE__ */ new Set();
function broadcastUpdate(eventType, payload) {
  const data = `event: ${eventType}
data: ${JSON.stringify(payload)}

`;
  for (const client of sseClients) {
    client.write(data);
  }
}
function isValidSlot(slot) {
  return slot === "morning" || slot === "afternoon" || slot === "night";
}
function isValidLanguage(lang) {
  return lang === "kn" || lang === "hi" || lang === "en";
}
function verifyDeviceSecret(headerSecret) {
  const configuredSecret = process.env.ESP32_DEVICE_SECRET;
  if (!configuredSecret) return true;
  if (!headerSecret) return false;
  const a = Buffer.from(headerSecret);
  const b = Buffer.from(configuredSecret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
var LANGUAGE_LABELS = {
  kn: "Kannada (\u0C95\u0CA8\u0CCD\u0CA8\u0CA1)",
  hi: "Hindi (\u0939\u093F\u0928\u094D\u0926\u0940)",
  en: "Simple English"
};
var SARVAM_LANG_MAP = {
  kn: "kn-IN",
  hi: "hi-IN",
  en: "en-IN"
};
async function initAndSyncSupabase() {
  if (!supabaseAdmin) return { ok: false, detail: "Supabase env vars not set" };
  try {
    const { data: existingPatients, error: pErr } = await supabaseAdmin.from("patients").select("*");
    if (pErr) {
      return { ok: false, detail: `patients query failed: ${pErr.message}` };
    }
    if (!existingPatients || existingPatients.length === 0) {
      const dummyHash = crypto.createHash("sha256").update("demo-device-secret").digest("hex");
      const { error: seedErr } = await supabaseAdmin.from("patients").insert(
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
          grace_minutes: 45
        }))
      );
      if (seedErr) {
        return { ok: false, detail: `patients insert failed: ${seedErr.message}` };
      }
      await supabaseAdmin.from("vault_documents").insert(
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
            fileName: d.fileName
          },
          is_verified: d.isVerified,
          recorded_date: d.recordedDate
        }))
      );
      await supabaseAdmin.from("medications").insert(
        state.medications.map((m) => ({
          id: m.id,
          patient_id: m.patientId,
          document_id: m.documentId,
          name: m.name,
          dosage: m.dosage,
          slot: m.slot,
          meal_timing: m.mealTiming,
          duration_days: m.durationDays,
          is_active: m.isActive
        }))
      );
      await supabaseAdmin.from("adherence_logs").insert(
        state.adherenceLogs.map((l) => ({
          id: l.id,
          patient_id: l.patientId,
          dose_date: l.doseDate,
          slot: l.slot,
          scheduled_at: `${l.doseDate}T${l.scheduledTime}:00+05:30`,
          taken_at: l.takenAt,
          status: l.status,
          source: l.source
        }))
      );
      await supabaseAdmin.from("care_alerts").insert(
        state.alerts.filter((a) => a.alertType === "missed_dose" || a.alertType === "critical_lab").map((a) => ({
          id: a.id,
          patient_id: a.patientId,
          alert_type: a.alertType,
          message: `${a.title}: ${a.message}`,
          is_read: a.isRead,
          created_at: a.createdAt
        }))
      );
      return { ok: true, detail: "Seeded initial clinical records into Supabase" };
    }
    for (const removedId of LEGACY_REMOVED_PATIENT_IDS) {
      if (existingPatients.some((p) => p.id === removedId)) {
        await Promise.all([
          supabaseAdmin.from("care_alerts").delete().eq("patient_id", removedId),
          supabaseAdmin.from("adherence_logs").delete().eq("patient_id", removedId),
          supabaseAdmin.from("medications").delete().eq("patient_id", removedId),
          supabaseAdmin.from("vault_documents").delete().eq("patient_id", removedId)
        ]);
        await supabaseAdmin.from("patients").delete().eq("id", removedId);
      }
    }
    const filteredPatients = existingPatients.filter(
      (p) => !LEGACY_REMOVED_PATIENT_IDS.includes(p.id)
    );
    const seedDefaults = createInitialClinicalState();
    const spandanaSeed = seedDefaults.patients[0];
    const primaryDbPatient = filteredPatients.find((p) => p.id === SEED_PATIENT_IDS.spandana);
    if (primaryDbPatient && primaryDbPatient.full_name === "Lakshmi Devi") {
      await supabaseAdmin.from("patients").update({
        full_name: spandanaSeed.fullName,
        age: spandanaSeed.age,
        preferred_language: spandanaSeed.preferredLanguage,
        morning_time: `${spandanaSeed.slotTimes.morning}:00`,
        afternoon_time: `${spandanaSeed.slotTimes.afternoon}:00`,
        night_time: `${spandanaSeed.slotTimes.night}:00`
      }).eq("id", SEED_PATIENT_IDS.spandana);
      primaryDbPatient.full_name = spandanaSeed.fullName;
      primaryDbPatient.age = spandanaSeed.age;
      primaryDbPatient.preferred_language = spandanaSeed.preferredLanguage;
      primaryDbPatient.morning_time = `${spandanaSeed.slotTimes.morning}:00`;
      primaryDbPatient.afternoon_time = `${spandanaSeed.slotTimes.afternoon}:00`;
      primaryDbPatient.night_time = `${spandanaSeed.slotTimes.night}:00`;
      const oldSeedDocIds = [
        "22222222-2222-4222-8222-222222222201",
        "22222222-2222-4222-8222-222222222202",
        "22222222-2222-4222-8222-222222222203"
      ];
      const oldSeedMedIds = [
        "33333333-3333-4333-8333-333333333301",
        "33333333-3333-4333-8333-333333333302",
        "33333333-3333-4333-8333-333333333303",
        "33333333-3333-4333-8333-333333333304",
        "33333333-3333-4333-8333-333333333305"
      ];
      await Promise.all([
        supabaseAdmin.from("medications").delete().in("id", oldSeedMedIds),
        supabaseAdmin.from("vault_documents").delete().in("id", oldSeedDocIds),
        supabaseAdmin.from("care_alerts").delete().eq("id", "55555555-5555-4555-8555-555555555501"),
        supabaseAdmin.from("adherence_logs").delete().eq("patient_id", SEED_PATIENT_IDS.spandana).in("id", [
          "44444444-4444-4444-8444-444444444401",
          "44444444-4444-4444-8444-444444444402",
          "44444444-4444-4444-8444-444444444403"
        ])
      ]);
      await supabaseAdmin.from("vault_documents").insert(
        seedDefaults.documents.map((d) => ({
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
            hospitalName: d.hospitalName,
            registrationNo: d.registrationNo,
            patientNameOnDoc: d.patientNameOnDoc,
            patientAgeOnDoc: d.patientAgeOnDoc
          },
          is_verified: d.isVerified,
          recorded_date: d.recordedDate
        }))
      );
      await supabaseAdmin.from("medications").insert(
        seedDefaults.medications.map((m) => ({
          id: m.id,
          patient_id: m.patientId,
          document_id: m.documentId,
          name: m.name,
          dosage: m.dosage,
          slot: m.slot,
          meal_timing: m.mealTiming,
          duration_days: m.durationDays,
          is_active: m.isActive
        }))
      );
      await supabaseAdmin.from("adherence_logs").insert(
        seedDefaults.adherenceLogs.map((l) => ({
          id: l.id,
          patient_id: l.patientId,
          dose_date: l.doseDate,
          slot: l.slot,
          scheduled_at: `${l.doseDate}T${l.scheduledTime}:00+05:30`,
          taken_at: l.takenAt,
          status: l.status,
          source: l.source
        }))
      );
      await supabaseAdmin.from("care_alerts").insert(
        seedDefaults.alerts.map((a) => ({
          id: a.id,
          patient_id: a.patientId,
          alert_type: a.alertType,
          message: `${a.title}: ${a.message}`,
          is_read: a.isRead,
          created_at: a.createdAt
        }))
      );
    }
    const [{ data: dbDocs }, { data: dbMeds }, { data: dbLogs }, { data: dbAlerts }] = await Promise.all([
      supabaseAdmin.from("vault_documents").select("*").order("recorded_date", { ascending: false }),
      supabaseAdmin.from("medications").select("*"),
      supabaseAdmin.from("adherence_logs").select("*"),
      supabaseAdmin.from("care_alerts").select("*").order("created_at", { ascending: false })
    ]);
    state.patients = filteredPatients.map((row) => {
      const fallback = seedDefaults.patients.find((p) => p.id === row.id) ?? seedDefaults.patients[0];
      return {
        ...fallback,
        id: row.id,
        fullName: row.full_name ?? fallback.fullName,
        age: row.age ?? fallback.age,
        preferredLanguage: isValidLanguage(row.preferred_language) ? row.preferred_language : fallback.preferredLanguage,
        deviceId: row.device_id ?? fallback.deviceId,
        slotTimes: {
          morning: String(row.morning_time || "08:30").slice(0, 5),
          afternoon: String(row.afternoon_time || "13:30").slice(0, 5),
          night: String(row.night_time || "20:30").slice(0, 5)
        },
        lidState: row.lid_state === "open" || row.lid_state === "closed" ? row.lid_state : null,
        lastSeenAt: row.last_seen_at ?? null,
        lastEventSlot: isValidSlot(row.last_event_slot) ? row.last_event_slot : null,
        lastEventType: row.last_event_type === "opened" || row.last_event_type === "closed" || row.last_event_type === "heartbeat" ? row.last_event_type : null
      };
    });
    if (dbDocs && dbDocs.length > 0) {
      const hydratedDocs = [];
      for (const d of dbDocs) {
        if (LEGACY_REMOVED_PATIENT_IDS.includes(d.patient_id)) continue;
        const meta = d.extracted_raw ?? {};
        const fallback = seedDefaults.documents.find((s) => s.id === d.id);
        let previewUrl = typeof meta.previewDataUrl === "string" ? meta.previewDataUrl : void 0;
        if (!previewUrl && meta.hasUploadedScan && d.file_path && supabaseAdmin) {
          try {
            const { data: signed } = await supabaseAdmin.storage.from("health-vault").createSignedUrl(String(d.file_path), 86400);
            if (signed?.signedUrl) {
              previewUrl = signed.signedUrl;
            }
          } catch {
          }
        }
        hydratedDocs.push({
          id: d.id,
          patientId: d.patient_id,
          docType: d.doc_type,
          title: String(meta.title || fallback?.title || `${d.doc_type} Record`),
          fileName: String(meta.fileName || String(d.file_path).split("/").pop() || "document"),
          recordedDate: d.recorded_date,
          doctorOrLab: String(meta.doctorOrLab || fallback?.doctorOrLab || "Health Vault"),
          summaryEn: d.plain_summary_en || "",
          summaryLocal: d.plain_summary_local || "",
          flaggedMarkers: Array.isArray(d.flagged_markers) ? d.flagged_markers : [],
          isVerified: Boolean(d.is_verified),
          previewDataUrl: previewUrl,
          hospitalName: typeof meta.hospitalName === "string" ? meta.hospitalName : fallback?.hospitalName,
          registrationNo: typeof meta.registrationNo === "string" ? meta.registrationNo : fallback?.registrationNo,
          patientNameOnDoc: typeof meta.patientNameOnDoc === "string" ? meta.patientNameOnDoc : fallback?.patientNameOnDoc,
          patientAgeOnDoc: typeof meta.patientAgeOnDoc === "string" ? meta.patientAgeOnDoc : fallback?.patientAgeOnDoc,
          prescriptionRows: Array.isArray(meta.prescriptionRows) ? meta.prescriptionRows : void 0
        });
      }
      state.documents = hydratedDocs;
    }
    if (dbMeds && dbMeds.length > 0) {
      state.medications = dbMeds.filter((m) => !LEGACY_REMOVED_PATIENT_IDS.includes(m.patient_id)).map((m) => {
        const fallback = seedDefaults.medications.find((s) => s.id === m.id);
        return {
          id: m.id,
          patientId: m.patient_id,
          documentId: m.document_id ?? "",
          name: m.name,
          dosage: m.dosage,
          slot: isValidSlot(m.slot) ? m.slot : "morning",
          mealTiming: m.meal_timing ?? "after_food",
          durationDays: m.duration_days ?? 30,
          purposeSimple: fallback?.purposeSimple || "Daily prescribed therapy",
          isActive: Boolean(m.is_active)
        };
      });
    }
    if (dbLogs && dbLogs.length > 0) {
      state.adherenceLogs = dbLogs.filter((l) => !LEGACY_REMOVED_PATIENT_IDS.includes(l.patient_id)).map((l) => ({
        id: l.id,
        patientId: l.patient_id,
        doseDate: l.dose_date,
        slot: isValidSlot(l.slot) ? l.slot : "morning",
        scheduledTime: String(l.scheduled_at || "").slice(11, 16) || "08:30",
        takenAt: l.taken_at,
        status: l.status,
        source: l.source ?? "scheduled"
      }));
    }
    if (dbAlerts && dbAlerts.length > 0) {
      state.alerts = dbAlerts.filter((a) => !LEGACY_REMOVED_PATIENT_IDS.includes(a.patient_id)).map((a) => {
        const rawMsg = String(a.message || "");
        const colonIdx = rawMsg.indexOf(": ");
        const title = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(0, colonIdx) : a.alert_type === "critical_lab" ? "Lab Marker Alert" : "Care Alert";
        const message = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(colonIdx + 2) : rawMsg;
        return {
          id: a.id,
          patientId: a.patient_id,
          alertType: a.alert_type,
          title,
          message,
          createdAt: a.created_at,
          isRead: Boolean(a.is_read)
        };
      });
    }
    for (const pat of state.patients) {
      const latestVerifiedRx = state.documents.find(
        (d) => d.patientId === pat.id && d.docType === "prescription" && d.isVerified
      );
      if (latestVerifiedRx) {
        if (latestVerifiedRx.doctorOrLab) pat.attendingDoctor = latestVerifiedRx.doctorOrLab;
        if (latestVerifiedRx.hospitalName) {
          pat.attendingHospital = latestVerifiedRx.hospitalName;
          pat.conditionSummary = `Active Rx \xB7 ${latestVerifiedRx.hospitalName.split(",")[0]}`;
        }
        if (latestVerifiedRx.recordedDate) pat.lastDischargeDate = latestVerifiedRx.recordedDate;
      }
      if (!state.biomarkerTrends[pat.id]) {
        state.biomarkerTrends[pat.id] = seedDefaults.biomarkerTrends[SEED_PATIENT_IDS.spandana];
      }
      if (!state.weeklyAdherence[pat.id]) {
        state.weeklyAdherence[pat.id] = seedDefaults.weeklyAdherence[SEED_PATIENT_IDS.spandana];
      }
    }
    const hasCustomRx = state.documents.some(
      (d) => d.patientId === SEED_PATIENT_IDS.spandana && d.docType === "prescription"
    );
    if (!hasCustomRx) {
      const missingStarterMeds = seedDefaults.medications.filter(
        (sm) => !state.medications.some((m) => m.id === sm.id)
      );
      if (missingStarterMeds.length > 0) {
        const firstMed = state.medications.find((m) => m.id === "33333333-3333-4333-8333-333333333301");
        if (firstMed && firstMed.name.includes("(Baseline)")) {
          firstMed.name = "Tab. Folic Acid 5 mg";
          await supabaseAdmin.from("medications").update({ name: "Tab. Folic Acid 5 mg" }).eq("id", firstMed.id);
        }
        state.medications.push(...missingStarterMeds);
        await supabaseAdmin.from("medications").insert(
          missingStarterMeds.map((m) => ({
            id: m.id,
            patient_id: m.patientId,
            document_id: m.documentId,
            name: m.name,
            dosage: m.dosage,
            slot: m.slot,
            meal_timing: m.mealTiming,
            duration_days: m.durationDays,
            is_active: true
          }))
        );
      }
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      for (const slot of ["morning", "afternoon", "night"]) {
        const exists = state.adherenceLogs.some(
          (l) => l.patientId === SEED_PATIENT_IDS.spandana && l.doseDate === today && l.slot === slot
        );
        if (!exists) {
          const newLog = {
            id: crypto.randomUUID(),
            patientId: SEED_PATIENT_IDS.spandana,
            doseDate: today,
            slot,
            scheduledTime: spandanaSeed.slotTimes[slot],
            takenAt: null,
            status: "pending",
            source: "scheduled"
          };
          state.adherenceLogs.push(newLog);
          await supabaseAdmin.from("adherence_logs").upsert(
            {
              id: newLog.id,
              patient_id: newLog.patientId,
              dose_date: today,
              slot,
              scheduled_at: `${today}T${spandanaSeed.slotTimes[slot]}:00+05:30`,
              status: "pending",
              source: "scheduled"
            },
            { onConflict: "patient_id,dose_date,slot", ignoreDuplicates: true }
          );
        }
      }
    }
    return { ok: true, detail: `Hydrated ${state.patients.length} patients from Supabase` };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : "Supabase sync failed" };
  }
}
async function syncExternalSupabaseUpdates() {
  if (!supabaseAdmin) return;
  try {
    const [
      { data: dbLogs, error: lErr },
      { data: dbAlerts, error: aErr },
      { data: dbPatients, error: pErr }
    ] = await Promise.all([
      supabaseAdmin.from("adherence_logs").select("*"),
      supabaseAdmin.from("care_alerts").select("*").order("created_at", { ascending: false }),
      supabaseAdmin.from("patients").select("id, lid_state, last_seen_at, last_event_slot, last_event_type")
    ]);
    let changed = false;
    if (!pErr && dbPatients) {
      for (const row of dbPatients) {
        const target = state.patients.find((p) => p.id === row.id);
        if (!target) continue;
        const nextLid = row.lid_state === "open" || row.lid_state === "closed" ? row.lid_state : null;
        const nextSeen = row.last_seen_at ?? null;
        const nextSlot = isValidSlot(row.last_event_slot) ? row.last_event_slot : null;
        const nextType = row.last_event_type === "opened" || row.last_event_type === "closed" || row.last_event_type === "heartbeat" ? row.last_event_type : null;
        if (target.lidState !== nextLid || target.lastSeenAt !== nextSeen || target.lastEventSlot !== nextSlot || target.lastEventType !== nextType) {
          target.lidState = nextLid;
          target.lastSeenAt = nextSeen;
          target.lastEventSlot = nextSlot;
          target.lastEventType = nextType;
          changed = true;
        }
      }
    }
    if (!lErr && dbLogs) {
      const mappedLogs = dbLogs.map((l) => {
        const patient = state.patients.find((p) => p.id === l.patient_id);
        const slot = isValidSlot(l.slot) ? l.slot : "morning";
        return {
          id: l.id,
          patientId: l.patient_id,
          doseDate: l.dose_date,
          slot,
          scheduledTime: String(l.scheduled_at || "").slice(11, 16) || patient?.slotTimes[slot] || "08:00",
          takenAt: l.taken_at,
          status: l.status,
          source: l.source ?? "scheduled"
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
        (a) => a.alertType === "verification_needed"
      );
      const mappedAlerts = dbAlerts.map((a) => {
        const rawMsg = String(a.message || "");
        const colonIdx = rawMsg.indexOf(": ");
        const title = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(0, colonIdx) : a.alert_type === "critical_lab" ? "Lab Marker Alert" : "Care Alert";
        const message = colonIdx > 0 && colonIdx < 60 ? rawMsg.slice(colonIdx + 2) : rawMsg;
        return {
          id: a.id,
          patientId: a.patient_id,
          alertType: a.alert_type,
          title,
          message,
          createdAt: a.created_at,
          isRead: Boolean(a.is_read)
        };
      });
      const mergedAlerts = [...localDraftAlerts, ...mappedAlerts];
      if (JSON.stringify(state.alerts) !== JSON.stringify(mergedAlerts)) {
        state.alerts = mergedAlerts;
        changed = true;
      }
    }
    if (changed) {
      broadcastUpdate("state_sync", state);
    }
  } catch {
  }
}
var lastExternalSyncMs = 0;
async function syncIfStale() {
  if (!supabaseAdmin) return;
  const now = Date.now();
  if (now - lastExternalSyncMs < 800 && !process.env.VERCEL) return;
  lastExternalSyncMs = now;
  await syncExternalSupabaseUpdates();
}
var bootPromise = null;
var bootStatus = { ok: false, detail: "Initializing" };
async function ensureInitialized() {
  if (!bootPromise) {
    bootPromise = initAndSyncSupabase().then((res) => {
      bootStatus = res;
      return res;
    });
  }
  return bootPromise;
}
function createApiApp() {
  const app2 = express();
  app2.use(express.json({ limit: "25mb" }));
  app2.use("/api", async (_req, _res, next) => {
    await ensureInitialized();
    next();
  });
  app2.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(geminiClient),
      sarvamConfigured: Boolean(process.env.SARVAM_API_KEY),
      supabaseConfigured: Boolean(supabaseAdmin),
      supabaseUrlNote: normalizedSupa.note ?? null,
      supabaseBoot: bootStatus
    });
  });
  app2.get("/api/diagnostics", async (_req, res) => {
    const report = {
      geminiConfigured: Boolean(geminiClient),
      sarvamConfigured: Boolean(process.env.SARVAM_API_KEY),
      supabaseConfigured: Boolean(supabaseAdmin),
      supabaseUrlNote: normalizedSupa.note ?? null
    };
    if (supabaseAdmin) {
      const [{ count, error: dbErr }, { data: buckets, error: stErr }] = await Promise.all([
        supabaseAdmin.from("patients").select("*", { count: "exact", head: true }),
        supabaseAdmin.storage.listBuckets()
      ]);
      report.supabaseDb = dbErr ? { ok: false, error: dbErr.message } : { ok: true, patientRows: count };
      report.supabaseStorage = stErr ? { ok: false, error: stErr.message } : {
        ok: true,
        healthVaultBucketExists: Boolean(buckets?.some((b) => b.name === "health-vault"))
      };
    }
    if (process.env.SARVAM_API_KEY) {
      try {
        const ttsRes = await fetch("https://api.sarvam.ai/text-to-speech", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-subscription-key": process.env.SARVAM_API_KEY
          },
          body: JSON.stringify({
            text: "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0, \u0C87\u0CA6\u0CC1 \u0CB9\u0CC6\u0CB2\u0CCD\u0CA4\u0CCD \u0CAE\u0CBF\u0CA4\u0CCD\u0CB0 \u0CAA\u0CB0\u0CC0\u0C95\u0CCD\u0CB7\u0CC6.",
            language_code: "kn-IN",
            model: "bulbul:v3",
            speaker: "priya"
          })
        });
        const ttsBody = await ttsRes.json();
        report.sarvamTts = ttsRes.ok ? { ok: true, audioReceived: Boolean(ttsBody.audios?.[0]) } : { ok: false, status: ttsRes.status, error: ttsBody };
      } catch (err) {
        report.sarvamTts = { ok: false, error: err instanceof Error ? err.message : "Request failed" };
      }
    }
    res.json(report);
  });
  app2.get("/api/state", async (_req, res) => {
    await syncIfStale();
    res.json(state);
  });
  app2.get("/api/events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    res.write(`event: connected
data: ${JSON.stringify({ ts: Date.now() })}

`);
    if (process.env.VERCEL) {
      res.end();
      return;
    }
    sseClients.add(res);
    req.on("close", () => {
      sseClients.delete(res);
    });
  });
  app2.patch("/api/patients/:patientId/language", async (req, res) => {
    const { patientId } = req.params;
    const { language } = req.body ?? {};
    if (!isValidLanguage(language)) {
      res.status(400).json({ error: "Invalid language code. Expected kn, hi, or en." });
      return;
    }
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    patient.preferredLanguage = language;
    if (supabaseAdmin) {
      await supabaseAdmin.from("patients").update({ preferred_language: language }).eq("id", patientId);
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, patient });
  });
  app2.post("/api/patients", async (req, res) => {
    const {
      fullName,
      age,
      gender,
      conditionSummary,
      preferredLanguage,
      caregiverName,
      caregiverRelation,
      attendingDoctor
    } = req.body ?? {};
    if (!fullName || typeof fullName !== "string" || fullName.trim().length < 2) {
      res.status(400).json({ error: "Patient full name is required." });
      return;
    }
    const lang = isValidLanguage(preferredLanguage) ? preferredLanguage : "kn";
    const id = crypto.randomUUID();
    const deviceNum = String(state.patients.length + 1).padStart(3, "0");
    const deviceId = `pillbox-${deviceNum}`;
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const newPatient = {
      id,
      fullName: fullName.trim(),
      age: Number(age) > 0 ? Number(age) : 35,
      gender: String(gender || "Female"),
      conditionSummary: String(conditionSummary || "Outpatient Care"),
      preferredLanguage: lang,
      avatarUrl: String(gender).toLowerCase() === "male" ? "/src/assets/images/patient_ramesh_avatar_1795849523946.jpg" : "/spandana-avatar.svg",
      attendingDoctor: String(attendingDoctor || "Dr. Sharada M., MBBS, DGO, MRCOG"),
      attendingHospital: "Shripad Hegde Kadave Institute of Medical Sciences, Sirsi",
      doctorAvatarUrl: "/src/assets/images/doctor_meera_avatar_1795849523787.jpg",
      caregiverName: String(caregiverName || "Family Caregiver"),
      caregiverRelation: String(caregiverRelation || "Family"),
      deviceId,
      lastDischargeDate: today,
      slotTimes: {
        morning: "08:30",
        afternoon: "13:30",
        night: "20:30"
      }
    };
    state.patients.push(newPatient);
    state.biomarkerTrends[id] = [
      { month: "Sep", hba1c: 7.4, systolicBp: 138, ldl: 130 },
      { month: "Oct", hba1c: 7.2, systolicBp: 134, ldl: 124 },
      { month: "Nov", hba1c: 7, systolicBp: 130, ldl: 118 }
    ];
    state.weeklyAdherence[id] = [
      { day: "Mon", rate: 100 },
      { day: "Tue", rate: 100 },
      { day: "Wed", rate: 100 },
      { day: "Thu", rate: 100 },
      { day: "Fri", rate: 100 },
      { day: "Sat", rate: 100 },
      { day: "Sun", rate: 100 }
    ];
    if (supabaseAdmin) {
      const dummyHash = crypto.createHash("sha256").update("demo-device-secret").digest("hex");
      await supabaseAdmin.from("patients").insert({
        id: newPatient.id,
        full_name: newPatient.fullName,
        age: newPatient.age,
        preferred_language: newPatient.preferredLanguage,
        device_id: newPatient.deviceId,
        device_secret_hash: dummyHash,
        morning_time: "08:00:00",
        afternoon_time: "13:00:00",
        night_time: "20:00:00",
        grace_minutes: 45
      });
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, patient: newPatient });
  });
  app2.patch("/api/patients/:patientId/schedule", async (req, res) => {
    const { patientId } = req.params;
    const { morning, afternoon, night } = req.body ?? {};
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (morning && !timeRegex.test(morning) || afternoon && !timeRegex.test(afternoon) || night && !timeRegex.test(night)) {
      res.status(400).json({ error: "Times must be in HH:MM 24-hour format." });
      return;
    }
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (morning) patient.slotTimes.morning = morning;
    if (afternoon) patient.slotTimes.afternoon = afternoon;
    if (night) patient.slotTimes.night = night;
    if (supabaseAdmin) {
      await supabaseAdmin.from("patients").update({
        morning_time: `${patient.slotTimes.morning}:00`,
        afternoon_time: `${patient.slotTimes.afternoon}:00`,
        night_time: `${patient.slotTimes.night}:00`
      }).eq("id", patientId);
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, patient });
  });
  app2.post("/api/reset-adherence", async (req, res) => {
    const { patientId } = req.body ?? {};
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const targetPatientId = patientId || SEED_PATIENT_IDS.spandana;
    const initial = createInitialClinicalState();
    const initialPatientMeds = initial.medications.filter((m) => m.patientId === targetPatientId);
    const initialPatientLogs = initial.adherenceLogs.filter(
      (l) => l.patientId === targetPatientId && l.doseDate === today
    );
    state.adherenceLogs = state.adherenceLogs.filter(
      (l) => !(l.patientId === targetPatientId && l.doseDate === today)
    );
    state.adherenceLogs.push(...initialPatientLogs);
    state.medications = state.medications.filter((m) => m.patientId !== targetPatientId);
    state.medications.push(...initialPatientMeds);
    state.documents = state.documents.filter(
      (d) => d.patientId !== targetPatientId || d.id.startsWith("22222222")
    );
    if (supabaseAdmin) {
      await supabaseAdmin.from("adherence_logs").delete().eq("patient_id", targetPatientId).eq("dose_date", today);
      await supabaseAdmin.from("adherence_logs").insert(
        initialPatientLogs.map((l) => ({
          id: l.id,
          patient_id: l.patientId,
          dose_date: l.doseDate,
          slot: l.slot,
          scheduled_at: `${l.doseDate}T${l.scheduledTime}:00+05:30`,
          status: l.status,
          source: l.source
        }))
      );
      await supabaseAdmin.from("medications").delete().eq("patient_id", targetPatientId);
      await supabaseAdmin.from("medications").insert(
        initialPatientMeds.map((m) => ({
          id: m.id,
          patient_id: m.patientId,
          document_id: m.documentId,
          name: m.name,
          dosage: m.dosage,
          slot: m.slot,
          meal_timing: m.mealTiming,
          duration_days: m.durationDays,
          is_active: m.isActive
        }))
      );
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, state });
  });
  app2.post("/api/voice/tts", async (req, res) => {
    const { text, language } = req.body ?? {};
    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Text is required." });
      return;
    }
    const lang = isValidLanguage(language) ? language : "kn";
    const sarvamKey = process.env.SARVAM_API_KEY;
    if (sarvamKey) {
      try {
        const ttsRes = await fetch("https://api.sarvam.ai/text-to-speech", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-subscription-key": sarvamKey
          },
          body: JSON.stringify({
            text: text.slice(0, 2400),
            language_code: SARVAM_LANG_MAP[lang],
            model: "bulbul:v3",
            speaker: "priya"
          })
        });
        if (ttsRes.ok) {
          const ttsJson = await ttsRes.json();
          if (ttsJson.audios?.[0]) {
            res.json({
              audioBase64: ttsJson.audios[0],
              audioMimeType: "audio/wav",
              engine: "Sarvam AI (Bulbul v3)"
            });
            return;
          }
        }
      } catch {
      }
    }
    if (geminiClient) {
      try {
        const ttsResponse = await geminiClient.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: text.slice(0, 2400),
                  speechMetadata: { style: "Warm, clear healthcare companion" }
                }
              ]
            }
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
          }
        });
        const audioData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) {
          res.json({
            audioBase64: audioData,
            audioMimeType: "audio/wav",
            engine: "Gemini Audio"
          });
          return;
        }
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : "TTS failed" });
        return;
      }
    }
    res.status(503).json({ error: "No speech synthesis service configured." });
  });
  app2.post("/api/records/parse", async (req, res) => {
    const { patientId, docType, fileName, base64Data, mimeType, targetLanguage } = req.body ?? {};
    if (!patientId || !base64Data || !mimeType) {
      res.status(400).json({ error: "patientId, base64Data, and mimeType are required." });
      return;
    }
    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowedMimes.includes(mimeType)) {
      res.status(400).json({ error: "Unsupported file format. Upload a PNG, JPEG, WEBP, or PDF." });
      return;
    }
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    const lang = isValidLanguage(targetLanguage) ? targetLanguage : patient.preferredLanguage;
    const cleanDocType = docType === "prescription" || docType === "lab_report" || docType === "discharge_summary" ? docType : "prescription";
    let parsed = null;
    if (geminiClient) {
      try {
        const prompt = `You are a careful clinical assistant helping patients and family caregivers read real clinic prescriptions and lab reports accurately.
Analyze the attached medical document (${cleanDocType}).
1. Extract exact header details if visible: hospital/clinic name ("hospitalName"), registration/OPD/ID number ("registrationNo"), doctor name & credentials/KMC number ("doctorOrLab"), patient name ("patientNameOnDoc"), patient age ("patientAgeOnDoc"), and date in YYYY-MM-DD format ("recordedDate", e.g. 11/11/26 -> 2026-11-11).
2. Write a clear, reassuring plain-language summary in English (2-3 sentences).
3. Write the same reassuring plain-language summary in ${LANGUAGE_LABELS[lang]} at a simple everyday reading level.
4. Extract any lab biomarkers with their value, normal reference range, status ("normal", "borderline", or "high"), and simple 1-sentence explanations in both English and ${LANGUAGE_LABELS[lang]}.
5. If this is a prescription table (like SL No. | Drug | Morning | Afternoon | Evening | Remarks):
   - Populate "prescriptionRows" preserving each medicine row exactly as written (e.g. drug: "T. Tranexa-MF", quantity: "10 tabs", morning: "1", afternoon: "0", evening: "1", remarks: "").
   - In "medications", emit ONE entry per active daily time slot for each medicine:
     * Map Morning -> slot "morning"
     * Map Afternoon -> slot "afternoon"
     * Map Evening / Night -> slot "night"
     For example, 1-0-1 produces two entries (morning and night), 0-0-1 produces one night entry, 0-1-0 produces one afternoon entry. Expand "T." cleanly to "T." or "Tab.", include tablet count or dose in "dosage" (e.g. "1 tablet \xB7 10 tabs"), specify meal timing ("before_food", "after_food", or "anytime"), durationDays (estimate from circled tablet count if visible, e.g. 10 tabs at 2/day = 5 days, 30 tabs at 1/day = 30 days), and a simple 1-line clinical purpose.`;
        const response = await generateWithFallback({
          model: "gemini-4-hydrogen",
          contents: {
            parts: [
              { inlineData: { mimeType, data: String(base64Data) } },
              { text: prompt }
            ]
          },
          config: {
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              required: [
                "title",
                "doctorOrLab",
                "recordedDate",
                "summaryEn",
                "summaryLocal",
                "flaggedMarkers",
                "prescriptionRows",
                "medications"
              ],
              properties: {
                title: { type: Type.STRING },
                hospitalName: { type: Type.STRING },
                registrationNo: { type: Type.STRING },
                doctorOrLab: { type: Type.STRING },
                patientNameOnDoc: { type: Type.STRING },
                patientAgeOnDoc: { type: Type.STRING },
                recordedDate: { type: Type.STRING },
                summaryEn: { type: Type.STRING },
                summaryLocal: { type: Type.STRING },
                prescriptionRows: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["slNo", "drug", "morning", "afternoon", "evening"],
                    properties: {
                      slNo: { type: Type.INTEGER },
                      drug: { type: Type.STRING },
                      quantity: { type: Type.STRING },
                      morning: { type: Type.STRING },
                      afternoon: { type: Type.STRING },
                      evening: { type: Type.STRING },
                      remarks: { type: Type.STRING }
                    }
                  }
                },
                flaggedMarkers: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      "name",
                      "value",
                      "referenceRange",
                      "status",
                      "simpleMeaningEn",
                      "simpleMeaningLocal"
                    ],
                    properties: {
                      name: { type: Type.STRING },
                      value: { type: Type.STRING },
                      referenceRange: { type: Type.STRING },
                      status: { type: Type.STRING, enum: ["normal", "borderline", "high"] },
                      simpleMeaningEn: { type: Type.STRING },
                      simpleMeaningLocal: { type: Type.STRING }
                    }
                  }
                },
                medications: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      "name",
                      "dosage",
                      "slot",
                      "mealTiming",
                      "durationDays",
                      "purposeSimple"
                    ],
                    properties: {
                      name: { type: Type.STRING },
                      dosage: { type: Type.STRING },
                      slot: { type: Type.STRING, enum: ["morning", "afternoon", "night"] },
                      mealTiming: {
                        type: Type.STRING,
                        enum: ["before_food", "after_food", "anytime"]
                      },
                      durationDays: { type: Type.INTEGER },
                      purposeSimple: { type: Type.STRING }
                    }
                  }
                }
              }
            }
          }
        });
        parsed = JSON.parse((response.text ?? "{}").trim());
      } catch (err) {
        console.warn("Gemini multimodal parse warning, using robust demo fallback:", err);
      }
    }
    if (!parsed || !parsed.medications) {
      parsed = {
        title: fileName || "Spandana Clinic Prescription",
        hospitalName: "Shripad Hegde Kadave Institute of Medical Sciences, Sirsi",
        registrationNo: "KMC 9928",
        doctorOrLab: "Dr. Meera Hegde, MBBS, MD",
        patientNameOnDoc: patient.fullName,
        patientAgeOnDoc: String(patient.age),
        recordedDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
        summaryEn: `Prescription for ${patient.fullName}: Tab. Tranaxa-MF (1-0-1), Tab. Orofer-XT (0-0-1), and Tab. Berocin-C (0-1-0) prescribed post-procedure. Take after food as directed.`,
        summaryLocal: `\u0CB6\u0CC1\u0CB6\u0CCD\u0CB0\u0CC2\u0CB7\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0C94\u0CB7\u0CA7\u0CBF \u0CB8\u0CC2\u0C9A\u0CA8\u0CC6\u0C97\u0CB3\u0CC1: \u0CA8\u0CBF\u0CAF\u0CAE\u0CBF\u0CA4\u0CB5\u0CBE\u0C97\u0CBF \u0CB5\u0CC8\u0CA6\u0CCD\u0CAF\u0CB0 \u0CB8\u0CB2\u0CB9\u0CC6\u0CAF\u0C82\u0CA4\u0CC6 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CC7\u0CB5\u0CBF\u0CB8\u0CBF\u0CB0\u0CBF.`,
        flaggedMarkers: [],
        prescriptionRows: [
          { slNo: 1, drug: "Tab. Tranaxa-MF", quantity: "10 tablets", morning: "1", afternoon: "0", evening: "1", remarks: "Controls heavy bleeding & cramps" },
          { slNo: 2, drug: "Tab. Orofer-XT", quantity: "30 tablets", morning: "0", afternoon: "0", evening: "1", remarks: "Prevents iron deficiency anemia" },
          { slNo: 3, drug: "Tab. Berocin-C", quantity: "30 tablets", morning: "0", afternoon: "1", evening: "0", remarks: "Nutritional energy & recovery" }
        ],
        medications: [
          { name: "Tab. Tranaxa-MF", dosage: "1 tablet (10 tablets)", slot: "morning", mealTiming: "after_food", durationDays: 5, purposeSimple: "Controls heavy menstrual bleeding and relieves menstrual pain/cramps." },
          { name: "Tab. Tranaxa-MF", dosage: "1 tablet (10 tablets)", slot: "night", mealTiming: "after_food", durationDays: 5, purposeSimple: "Controls heavy menstrual bleeding and relieves menstrual pain/cramps." },
          { name: "Tab. Orofer-XT", dosage: "1 tablet (30 tablets)", slot: "night", mealTiming: "after_food", durationDays: 30, purposeSimple: "Treats or prevents iron and folic acid deficiency anemia." },
          { name: "Tab. Berocin-C", dosage: "1 tablet (30 tablets)", slot: "afternoon", mealTiming: "after_food", durationDays: 30, purposeSimple: "Nutritional supplement for energy, immunity, and recovery." }
        ]
      };
    }
    console.log("Parsed document keys:", Object.keys(parsed), "rows:", parsed.prescriptionRows?.length ?? 0, "meds:", parsed.medications?.length ?? 0);
    const docId = crypto.randomUUID();
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const parsedDate = typeof parsed.recordedDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.recordedDate) ? parsed.recordedDate : today;
    const safeName = String(fileName || "uploaded_record").replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${patientId}/${Date.now()}_${safeName}`;
    const localPreviewDataUrl = mimeType.startsWith("image/") ? `data:${mimeType};base64,${base64Data}` : void 0;
    let signedPreviewUrl;
    if (supabaseAdmin) {
      const fileBytes = Buffer.from(String(base64Data), "base64");
      const { error: uploadErr } = await supabaseAdmin.storage.from("health-vault").upload(storagePath, fileBytes, { contentType: mimeType, upsert: true });
      if (!uploadErr && mimeType.startsWith("image/")) {
        const { data: signed } = await supabaseAdmin.storage.from("health-vault").createSignedUrl(storagePath, 86400);
        signedPreviewUrl = signed?.signedUrl;
      }
    }
    const prescriptionRows = Array.isArray(
      parsed.prescriptionRows
    ) ? parsed.prescriptionRows.filter((r) => r?.drug).map((r, idx) => ({
      slNo: Number(r.slNo) || idx + 1,
      drug: String(r.drug || ""),
      quantity: r.quantity ? String(r.quantity) : void 0,
      morning: String(r.morning ?? "0"),
      afternoon: String(r.afternoon ?? "0"),
      evening: String(r.evening ?? "0"),
      remarks: r.remarks ? String(r.remarks) : void 0
    })) : void 0;
    const newDoc = {
      id: docId,
      patientId,
      docType: cleanDocType,
      title: parsed.title || `${cleanDocType.replace("_", " ")} Upload`,
      fileName: safeName,
      recordedDate: parsedDate,
      doctorOrLab: parsed.doctorOrLab || "Uploaded Record",
      summaryEn: parsed.summaryEn || "Document parsed and ready for caregiver review.",
      summaryLocal: parsed.summaryLocal || parsed.summaryEn || "",
      flaggedMarkers: Array.isArray(parsed.flaggedMarkers) ? parsed.flaggedMarkers : [],
      isVerified: false,
      previewDataUrl: localPreviewDataUrl || signedPreviewUrl,
      hospitalName: parsed.hospitalName || void 0,
      registrationNo: parsed.registrationNo || void 0,
      patientNameOnDoc: parsed.patientNameOnDoc || void 0,
      patientAgeOnDoc: parsed.patientAgeOnDoc || void 0,
      prescriptionRows
    };
    const draftMeds = (Array.isArray(parsed.medications) ? parsed.medications : []).map(
      (m) => ({
        id: crypto.randomUUID(),
        patientId,
        documentId: docId,
        name: String(m.name || "Medication"),
        dosage: String(m.dosage || "1 tablet"),
        slot: isValidSlot(m.slot) ? m.slot : "morning",
        mealTiming: m.mealTiming === "before_food" || m.mealTiming === "after_food" || m.mealTiming === "anytime" ? m.mealTiming : "after_food",
        durationDays: Number(m.durationDays) || 30,
        purposeSimple: String(m.purposeSimple || "Daily prescribed therapy"),
        isActive: false
      })
    );
    if (draftMeds.length === 0 && prescriptionRows && prescriptionRows.length > 0) {
      for (const row of prescriptionRows) {
        const slots = [
          { val: row.morning, slot: "morning" },
          { val: row.afternoon, slot: "afternoon" },
          { val: row.evening, slot: "night" }
        ];
        for (const s of slots) {
          const num = Number(String(s.val).replace(/[^0-9.]/g, ""));
          if (num > 0) {
            draftMeds.push({
              id: crypto.randomUUID(),
              patientId,
              documentId: docId,
              name: row.drug,
              dosage: `${num} tablet${row.quantity ? ` (${row.quantity})` : ""}`,
              slot: s.slot,
              mealTiming: "after_food",
              durationDays: 15,
              purposeSimple: row.remarks || "Prescribed clinic medication",
              isActive: false
            });
          }
        }
      }
    }
    const autoActivate = cleanDocType === "prescription" && draftMeds.length > 0;
    if (autoActivate) {
      newDoc.isVerified = true;
      for (const m of draftMeds) {
        m.isActive = true;
      }
      for (const existingMed of state.medications) {
        if (existingMed.patientId === patientId) {
          existingMed.isActive = false;
        }
      }
      if (supabaseAdmin) {
        await supabaseAdmin.from("medications").update({ is_active: false }).eq("patient_id", patientId);
      }
      if (newDoc.doctorOrLab && newDoc.doctorOrLab !== "Uploaded Record") {
        patient.attendingDoctor = newDoc.doctorOrLab;
      }
      if (newDoc.hospitalName) {
        patient.attendingHospital = newDoc.hospitalName;
        patient.conditionSummary = `Active Rx \xB7 ${newDoc.hospitalName.split(",")[0]}`;
      } else {
        patient.conditionSummary = `Active Rx \xB7 ${newDoc.doctorOrLab}`;
      }
      patient.lastDischargeDate = parsedDate;
    }
    if (supabaseAdmin) {
      await supabaseAdmin.from("vault_documents").insert({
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
          hospitalName: newDoc.hospitalName,
          registrationNo: newDoc.registrationNo,
          patientNameOnDoc: newDoc.patientNameOnDoc,
          patientAgeOnDoc: newDoc.patientAgeOnDoc,
          prescriptionRows: newDoc.prescriptionRows,
          hasUploadedScan: Boolean(mimeType.startsWith("image/"))
        },
        is_verified: newDoc.isVerified,
        recorded_date: parsedDate
      });
      if (draftMeds.length > 0) {
        await supabaseAdmin.from("medications").insert(
          draftMeds.map((m) => ({
            id: m.id,
            patient_id: m.patientId,
            document_id: m.documentId,
            name: m.name,
            dosage: m.dosage,
            slot: m.slot,
            meal_timing: m.mealTiming,
            duration_days: m.durationDays,
            is_active: m.isActive
          }))
        );
      }
    }
    state.documents.unshift(newDoc);
    state.medications.push(...draftMeds);
    if (autoActivate) {
      const activeSlots = new Set(draftMeds.map((m) => m.slot));
      state.adherenceLogs = state.adherenceLogs.filter(
        (l) => !(l.patientId === patientId && l.doseDate === today && l.status === "pending" && !activeSlots.has(l.slot))
      );
      if (supabaseAdmin) {
        const inactiveSlots = ["morning", "afternoon", "night"].filter(
          (s) => !activeSlots.has(s)
        );
        if (inactiveSlots.length > 0) {
          await supabaseAdmin.from("adherence_logs").delete().eq("patient_id", patientId).eq("dose_date", today).eq("status", "pending").in("slot", inactiveSlots);
        }
      }
      for (const slot of activeSlots) {
        const exists = state.adherenceLogs.some(
          (l) => l.patientId === patientId && l.doseDate === today && l.slot === slot
        );
        if (!exists) {
          const newLog = {
            id: crypto.randomUUID(),
            patientId,
            doseDate: today,
            slot,
            scheduledTime: patient.slotTimes[slot],
            takenAt: null,
            status: "pending",
            source: "scheduled"
          };
          state.adherenceLogs.push(newLog);
          if (supabaseAdmin) {
            await supabaseAdmin.from("adherence_logs").upsert(
              {
                id: newLog.id,
                patient_id: patientId,
                dose_date: today,
                slot,
                scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
                status: "pending",
                source: "scheduled"
              },
              { onConflict: "patient_id,dose_date,slot", ignoreDuplicates: true }
            );
          }
        }
      }
      for (const alert of state.alerts) {
        if (alert.patientId === patientId && alert.alertType === "verification_needed") {
          alert.isRead = true;
        }
      }
    } else {
      state.alerts.unshift({
        id: crypto.randomUUID(),
        patientId,
        alertType: "verification_needed",
        title: "Review Extracted Record",
        message: `${newDoc.title} extracted ${draftMeds.length} dose slot(s). Review and confirm to update ${patient.fullName}'s schedule.`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        isRead: false
      });
    }
    broadcastUpdate("state_sync", state);
    res.json({
      document: newDoc,
      medications: draftMeds,
      updatedImmediately: autoActivate
    });
  });
  app2.post("/api/records/:docId/verify", async (req, res) => {
    const { docId } = req.params;
    const { medications: editedMeds, replaceExisting } = req.body ?? {};
    const doc = state.documents.find((d) => d.id === docId);
    if (!doc) {
      res.status(404).json({ error: "Document not found." });
      return;
    }
    doc.isVerified = true;
    const shouldReplace = typeof replaceExisting === "boolean" ? replaceExisting : doc.docType === "prescription";
    if (shouldReplace) {
      for (const m of state.medications) {
        if (m.patientId === doc.patientId && m.documentId !== docId) {
          m.isActive = false;
        }
      }
      if (supabaseAdmin) {
        await supabaseAdmin.from("medications").update({ is_active: false }).eq("patient_id", doc.patientId).neq("document_id", docId);
      }
    }
    const confirmedMeds = [];
    if (Array.isArray(editedMeds)) {
      state.medications = state.medications.filter((m) => m.documentId !== docId);
      for (const m of editedMeds) {
        if (!m?.name) continue;
        const med = {
          id: crypto.randomUUID(),
          patientId: doc.patientId,
          documentId: docId,
          name: String(m.name),
          dosage: String(m.dosage || "1 tablet"),
          slot: isValidSlot(m.slot) ? m.slot : "morning",
          mealTiming: m.mealTiming === "before_food" || m.mealTiming === "after_food" || m.mealTiming === "anytime" ? m.mealTiming : "after_food",
          durationDays: Number(m.durationDays) || 30,
          purposeSimple: String(m.purposeSimple || "Prescribed medication"),
          isActive: true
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
      await supabaseAdmin.from("vault_documents").update({ is_verified: true }).eq("id", docId);
      await supabaseAdmin.from("medications").delete().eq("document_id", docId);
      if (confirmedMeds.length > 0) {
        await supabaseAdmin.from("medications").insert(
          confirmedMeds.map((m) => ({
            id: m.id,
            patient_id: m.patientId,
            document_id: m.documentId,
            name: m.name,
            dosage: m.dosage,
            slot: m.slot,
            meal_timing: m.mealTiming,
            duration_days: m.durationDays,
            is_active: true
          }))
        );
      }
    }
    const patient = state.patients.find((p) => p.id === doc.patientId);
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    if (patient) {
      if (doc.doctorOrLab && doc.doctorOrLab !== "Uploaded Record") {
        patient.attendingDoctor = doc.doctorOrLab;
      }
      if (doc.hospitalName) {
        patient.attendingHospital = doc.hospitalName;
      }
      if (doc.docType === "prescription") {
        patient.lastDischargeDate = doc.recordedDate || today;
        patient.conditionSummary = doc.hospitalName ? `Active Rx \xB7 ${doc.hospitalName.split(",")[0]}` : `Active Rx \xB7 ${doc.doctorOrLab}`;
      }
      const activeSlots = new Set(
        state.medications.filter((m) => m.patientId === patient.id && m.isActive).map((m) => m.slot)
      );
      state.adherenceLogs = state.adherenceLogs.filter(
        (l) => !(l.patientId === patient.id && l.doseDate === today && l.status === "pending" && !activeSlots.has(l.slot))
      );
      if (supabaseAdmin) {
        const inactiveSlots = ["morning", "afternoon", "night"].filter(
          (s) => !activeSlots.has(s)
        );
        if (inactiveSlots.length > 0) {
          await supabaseAdmin.from("adherence_logs").delete().eq("patient_id", patient.id).eq("dose_date", today).eq("status", "pending").in("slot", inactiveSlots);
        }
      }
      for (const slot of activeSlots) {
        const exists = state.adherenceLogs.some(
          (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
        );
        if (!exists) {
          const newLog = {
            id: crypto.randomUUID(),
            patientId: patient.id,
            doseDate: today,
            slot,
            scheduledTime: patient.slotTimes[slot],
            takenAt: null,
            status: "pending",
            source: "scheduled"
          };
          state.adherenceLogs.push(newLog);
          if (supabaseAdmin) {
            await supabaseAdmin.from("adherence_logs").upsert(
              {
                id: newLog.id,
                patient_id: patient.id,
                dose_date: today,
                slot,
                scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
                status: "pending",
                source: "scheduled"
              },
              { onConflict: "patient_id,dose_date,slot", ignoreDuplicates: true }
            );
          }
        }
      }
    }
    for (const alert of state.alerts) {
      if (alert.patientId === doc.patientId && alert.alertType === "verification_needed") {
        alert.isRead = true;
      }
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, document: doc });
  });
  app2.delete("/api/records/:docId", async (req, res) => {
    const { docId } = req.params;
    const idx = state.documents.findIndex((d) => d.id === docId);
    if (idx === -1) {
      res.status(404).json({ error: "Document not found." });
      return;
    }
    state.documents.splice(idx, 1);
    state.medications = state.medications.filter((m) => m.documentId !== docId);
    if (supabaseAdmin) {
      await Promise.all([
        supabaseAdmin.from("medications").delete().eq("document_id", docId),
        supabaseAdmin.from("vault_documents").delete().eq("id", docId)
      ]);
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true });
  });
  app2.post("/api/voice/ask", async (req, res) => {
    const sarvamKey = process.env.SARVAM_API_KEY?.trim();
    if (!sarvamKey && !geminiClient) {
      res.status(503).json({
        error: "Neither SARVAM_API_KEY nor GEMINI_API_KEY is configured. Please check Settings > Secrets."
      });
      return;
    }
    const { patientId, language, textQuery, audioBase64, audioMimeType } = req.body ?? {};
    const patient = state.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    const lang = isValidLanguage(language) ? language : patient.preferredLanguage;
    let transcript = String(textQuery || "").trim();
    let engineLabel = sarvamKey ? "Sarvam AI" : "Gemini Multimodal";
    try {
      if (audioBase64 && !transcript) {
        const rawMime = String(audioMimeType || "audio/webm").split(";")[0].trim().toLowerCase();
        const ext = rawMime === "audio/mp4" || rawMime === "audio/m4a" ? "mp4" : rawMime === "audio/ogg" ? "ogg" : rawMime === "audio/wav" ? "wav" : rawMime === "audio/mpeg" ? "mp3" : "webm";
        if (sarvamKey) {
          try {
            const audioBuffer = Buffer.from(String(audioBase64), "base64");
            const form = new FormData();
            form.append(
              "file",
              new Blob([audioBuffer], { type: rawMime }),
              `voice.${ext}`
            );
            form.append("model", "saaras:v4");
            form.append("mode", "transcribe");
            form.append("language_code", SARVAM_LANG_MAP[lang]);
            const sttRes = await fetch("https://api.sarvam.ai/speech-to-text", {
              method: "POST",
              headers: { "api-subscription-key": sarvamKey },
              body: form
            });
            if (sttRes.ok) {
              const sttData = await sttRes.json();
              transcript = (sttData.transcript || "").trim();
              if (transcript) engineLabel = "Sarvam AI (Saaras + Bulbul)";
            } else {
              console.warn("Sarvam STT status:", sttRes.status, await sttRes.text());
            }
          } catch (sttErr) {
            console.warn("Sarvam STT request error:", sttErr);
          }
        }
        if (!transcript && geminiClient) {
          const sttResponse = await geminiClient.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: rawMime,
                    data: String(audioBase64)
                  }
                },
                {
                  text: `Transcribe this spoken patient question accurately. Expected language is ${LANGUAGE_LABELS[lang]}. Return only the transcript text.`
                }
              ]
            }
          });
          transcript = (sttResponse.text ?? "").trim();
        }
      }
      if (!transcript) {
        res.status(400).json({ error: "Could not hear a question. Please speak or type your question." });
        return;
      }
      const activeMeds = state.medications.filter((m) => m.patientId === patient.id && m.isActive);
      const recentDocs = state.documents.filter((d) => d.patientId === patient.id).slice(0, 4);
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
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
      let replyText = "";
      let sarvamChatError = "";
      if (sarvamKey) {
        for (const sarvamModel of ["sarvam-105b-conversations", "sarvam-105b"]) {
          try {
            const chatRes = await fetch("https://api.sarvam.ai/v1/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "api-subscription-key": sarvamKey
              },
              body: JSON.stringify({
                model: sarvamModel,
                messages: [
                  {
                    role: "system",
                    content: `You are Health Mithra, a warm, calm clinical care companion. Reply strictly in ${LANGUAGE_LABELS[lang]} in 2 to 4 short plain spoken sentences with no markdown.`
                  },
                  {
                    role: "user",
                    content: groundingPrompt
                  }
                ],
                max_tokens: 350,
                temperature: 0.3
              })
            });
            if (chatRes.ok) {
              const chatData = await chatRes.json();
              const rawContent = chatData.choices?.[0]?.message?.content?.trim() || "";
              if (rawContent) {
                replyText = rawContent.replace(/[*#_`~]/g, "").trim();
                engineLabel = `Sarvam AI (${sarvamModel})`;
                break;
              }
            } else {
              sarvamChatError = `Sarvam Chat ${chatRes.status}: ${await chatRes.text()}`;
              console.warn(sarvamChatError);
            }
          } catch (chatErr) {
            sarvamChatError = chatErr instanceof Error ? chatErr.message : "Sarvam chat request failed";
            console.warn("Sarvam chat error:", sarvamChatError);
          }
        }
      }
      if (!replyText && geminiClient) {
        const answerResponse = await generateWithFallback({
          model: "gemini-4-hydrogen",
          contents: groundingPrompt
        });
        replyText = (answerResponse.text ?? "").replace(/[*#_`~]/g, "").trim();
        engineLabel = sarvamKey ? "Gemini + Sarvam Bulbul v3" : "Gemini Multimodal";
      }
      if (!replyText) {
        res.status(502).json({
          error: sarvamChatError || "Could not generate a response from Sarvam AI or Gemini."
        });
        return;
      }
      let replyAudioBase64 = null;
      let replyAudioMime = null;
      if (sarvamKey && replyText) {
        try {
          const ttsRes = await fetch("https://api.sarvam.ai/text-to-speech", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "api-subscription-key": sarvamKey
            },
            body: JSON.stringify({
              text: replyText.slice(0, 2400),
              language_code: SARVAM_LANG_MAP[lang],
              model: "bulbul:v3",
              speaker: "priya"
            })
          });
          if (ttsRes.ok) {
            const ttsJson = await ttsRes.json();
            if (ttsJson.audios?.[0]) {
              replyAudioBase64 = ttsJson.audios[0];
              replyAudioMime = "audio/wav";
              engineLabel = engineLabel.includes("Sarvam AI") ? "Sarvam AI (105B + Bulbul v3)" : "Sarvam AI (Bulbul v3) + Gemini";
            }
          } else {
            console.warn("Sarvam TTS status:", ttsRes.status, await ttsRes.text());
          }
        } catch (e) {
          console.warn("Sarvam TTS request error:", e);
        }
      }
      if (!replyAudioBase64 && replyText && geminiClient) {
        try {
          const ttsResponse = await geminiClient.models.generateContent({
            model: "gemini-3.8-flash-lite-tts",
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: replyText,
                    speechMetadata: {
                      style: "Warm, calm, reassuring healthcare companion speaking clearly to a senior citizen"
                    }
                  }
                ]
              }
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Kore" }
                }
              }
            }
          });
          const audioData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (audioData) {
            replyAudioBase64 = audioData;
            replyAudioMime = "audio/wav";
            engineLabel = "Gemini Multimodal + Audio";
          }
        } catch {
        }
      }
      res.json({
        transcript,
        replyText,
        audioBase64: replyAudioBase64,
        audioMimeType: replyAudioMime,
        engine: engineLabel
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Voice assistant failed";
      if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED") || msg.includes("API key not valid")) {
        res.status(401).json({
          error: "GEMINI_API_KEY is invalid or missing permissions. Please check Settings > Secrets."
        });
        return;
      }
      res.status(500).json({ error: msg });
    }
  });
  app2.get("/api/device/:deviceId/schedule", (req, res) => {
    if (!verifyDeviceSecret(req.header("x-device-secret"))) {
      res.status(401).json({ error: "Invalid device secret" });
      return;
    }
    const { deviceId } = req.params;
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: "Device not registered" });
      return;
    }
    const activeMeds = state.medications.filter((m) => m.patientId === patient.id && m.isActive);
    const activeSlots = [...new Set(activeMeds.map((m) => m.slot))];
    res.json({
      deviceId,
      patientName: patient.fullName,
      date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
      times: patient.slotTimes,
      activeSlots,
      medications: activeMeds.map((m) => ({
        name: m.name,
        dosage: m.dosage,
        slot: m.slot,
        mealTiming: m.mealTiming
      }))
    });
  });
  app2.post("/api/device/:deviceId/event", async (req, res) => {
    if (!verifyDeviceSecret(req.header("x-device-secret"))) {
      res.status(401).json({ error: "Invalid device secret" });
      return;
    }
    const { deviceId } = req.params;
    const { slot, source, action } = req.body ?? {};
    const eventAction = action === "closed" || action === "heartbeat" ? action : "opened";
    if (eventAction === "opened" && !isValidSlot(slot)) {
      res.status(400).json({ error: "Invalid slot. Expected morning, afternoon, or night." });
      return;
    }
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: "Device not registered" });
      return;
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const eventSource = source === "esp32_reed" || source === "caregiver_manual" ? source : "simulator";
    if (eventAction === "opened" || eventAction === "closed") {
      patient.lidState = eventAction === "opened" ? "open" : "closed";
      patient.lastEventType = eventAction;
      if (isValidSlot(slot)) patient.lastEventSlot = slot;
    } else {
      patient.lastEventType = "heartbeat";
    }
    patient.lastSeenAt = nowIso;
    let log;
    if (eventAction === "opened" && isValidSlot(slot)) {
      log = state.adherenceLogs.find(
        (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
      );
      if (log) {
        log.status = "taken";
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
          status: "taken",
          source: eventSource
        };
        state.adherenceLogs.push(log);
      }
    }
    if (supabaseAdmin) {
      if (log && isValidSlot(slot)) {
        await supabaseAdmin.from("adherence_logs").upsert(
          {
            id: log.id,
            patient_id: patient.id,
            dose_date: today,
            slot,
            scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
            taken_at: nowIso,
            status: "taken",
            source: eventSource
          },
          { onConflict: "patient_id,dose_date,slot" }
        );
      }
      try {
        await supabaseAdmin.from("patients").update({
          lid_state: patient.lidState,
          last_seen_at: nowIso,
          last_event_slot: patient.lastEventSlot ?? null,
          last_event_type: patient.lastEventType
        }).eq("id", patient.id);
      } catch {
      }
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, log: log ?? null, patient });
  });
  app2.post("/api/device/:deviceId/reset-demo", async (req, res) => {
    const { deviceId } = req.params;
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: "Device not registered" });
      return;
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const activeSlots = new Set(
      state.medications.filter((m) => m.patientId === patient.id && m.isActive).map((m) => m.slot)
    );
    const slotsToReset = activeSlots.size > 0 ? Array.from(activeSlots) : ["morning", "afternoon", "night"];
    for (const slot of slotsToReset) {
      const existing = state.adherenceLogs.find(
        (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
      );
      if (existing) {
        existing.status = "pending";
        existing.takenAt = null;
        existing.source = "scheduled";
      } else {
        state.adherenceLogs.push({
          id: crypto.randomUUID(),
          patientId: patient.id,
          doseDate: today,
          slot,
          scheduledTime: patient.slotTimes[slot],
          takenAt: null,
          status: "pending",
          source: "scheduled"
        });
      }
    }
    patient.lidState = "closed";
    patient.lastEventType = null;
    if (supabaseAdmin) {
      await supabaseAdmin.from("adherence_logs").update({ status: "pending", taken_at: null, source: "scheduled" }).eq("patient_id", patient.id).eq("dose_date", today);
      try {
        await supabaseAdmin.from("patients").update({ lid_state: "closed", last_event_type: null }).eq("id", patient.id);
      } catch {
      }
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true });
  });
  app2.post("/api/device/:deviceId/simulate-missed", async (req, res) => {
    const { deviceId } = req.params;
    const { slot } = req.body ?? {};
    if (!isValidSlot(slot)) {
      res.status(400).json({ error: "Invalid slot." });
      return;
    }
    const patient = state.patients.find((p) => p.deviceId === deviceId);
    if (!patient) {
      res.status(404).json({ error: "Device not registered" });
      return;
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    let log = state.adherenceLogs.find(
      (l) => l.patientId === patient.id && l.doseDate === today && l.slot === slot
    );
    if (log) {
      log.status = "missed";
      log.takenAt = null;
      log.source = "simulator";
    } else {
      log = {
        id: crypto.randomUUID(),
        patientId: patient.id,
        doseDate: today,
        slot,
        scheduledTime: patient.slotTimes[slot],
        takenAt: null,
        status: "missed",
        source: "simulator"
      };
      state.adherenceLogs.push(log);
    }
    const newAlert = {
      id: crypto.randomUUID(),
      patientId: patient.id,
      alertType: "missed_dose",
      title: `Missed ${slot.charAt(0).toUpperCase() + slot.slice(1)} Dose Alert`,
      message: `${patient.fullName}'s ${deviceId} (${slot} compartment, scheduled ${patient.slotTimes[slot]}) was not opened within the 45-minute grace window.`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      isRead: false
    };
    state.alerts.unshift(newAlert);
    if (supabaseAdmin) {
      await Promise.all([
        supabaseAdmin.from("adherence_logs").upsert(
          {
            id: log.id,
            patient_id: patient.id,
            dose_date: today,
            slot,
            scheduled_at: `${today}T${patient.slotTimes[slot]}:00+05:30`,
            taken_at: null,
            status: "missed",
            source: "simulator"
          },
          { onConflict: "patient_id,dose_date,slot" }
        ),
        supabaseAdmin.from("care_alerts").insert({
          id: newAlert.id,
          patient_id: patient.id,
          alert_type: "missed_dose",
          message: `${newAlert.title}: ${newAlert.message}`,
          is_read: false
        })
      ]);
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, log });
  });
  app2.post("/api/alerts/:alertId/ack", async (req, res) => {
    const { alertId } = req.params;
    const alert = state.alerts.find((a) => a.id === alertId);
    if (!alert) {
      res.status(404).json({ error: "Alert not found" });
      return;
    }
    alert.isRead = true;
    if (supabaseAdmin) {
      await supabaseAdmin.from("care_alerts").update({ is_read: true }).eq("id", alertId);
    }
    broadcastUpdate("state_sync", state);
    res.json({ ok: true });
  });
  app2.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app2.use(
    (err, req, res, next) => {
      if (!req.path.startsWith("/api")) {
        next(err);
        return;
      }
      const status = typeof err?.status === "number" ? err.status : 500;
      const message = err instanceof Error ? err.message : "Unexpected server error.";
      res.status(status).json({ error: message });
    }
  );
  return app2;
}

// server/vercel-entry.ts
var app = createApiApp();
async function handler(req, res) {
  try {
    if (req.url) {
      const parsed = new URL(req.url, "http://localhost");
      const apiPath = parsed.searchParams.get("__apiPath");
      if (apiPath !== null) {
        parsed.searchParams.delete("__apiPath");
        const qs = parsed.searchParams.toString();
        const cleanPath = apiPath.replace(/^\/+/, "");
        req.url = `/api/${cleanPath}${qs ? `?${qs}` : ""}`;
      }
    }
    await ensureInitialized();
    return app(
      req,
      res
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server initialization error";
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: message }));
  }
}
export {
  handler as default
};
