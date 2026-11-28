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
  lakshmi: "11111111-1111-4111-8111-111111111101",
  ramesh: "11111111-1111-4111-8111-111111111102"
};
function createInitialClinicalState() {
  const today = todayIso();
  return {
    patients: [
      {
        id: SEED_PATIENT_IDS.lakshmi,
        fullName: "Lakshmi Devi",
        age: 68,
        gender: "Female",
        conditionSummary: "Type 2 Diabetes \xB7 Post-CABG Recovery",
        preferredLanguage: "kn",
        avatarUrl: "/src/assets/images/patient_lakshmi_avatar_1795849523015.jpg",
        attendingDoctor: "Dr. Priya Sharma, MD",
        attendingHospital: "St. Mary Heart Institute, Bengaluru",
        doctorAvatarUrl: "/src/assets/images/doctor_meera_avatar_1795849523787.jpg",
        caregiverName: "Ananya Rao",
        caregiverRelation: "Daughter",
        deviceId: "pillbox-001",
        lastDischargeDate: "2026-11-12",
        slotTimes: {
          morning: "08:00",
          afternoon: "13:00",
          night: "20:00"
        }
      },
      {
        id: SEED_PATIENT_IDS.ramesh,
        fullName: "Ramesh Kulkarni",
        age: 72,
        gender: "Male",
        conditionSummary: "Hypertension \xB7 Chronic Kidney Care Stage 2",
        preferredLanguage: "hi",
        avatarUrl: "/src/assets/images/patient_ramesh_avatar_1795849523946.jpg",
        attendingDoctor: "Dr. Priya Sharma, MD",
        attendingHospital: "St. Mary Heart Institute, Bengaluru",
        doctorAvatarUrl: "/src/assets/images/doctor_meera_avatar_1795849523787.jpg",
        caregiverName: "Vikram Kulkarni",
        caregiverRelation: "Son",
        deviceId: "pillbox-002",
        lastDischargeDate: "2026-11-04",
        slotTimes: {
          morning: "07:30",
          afternoon: "13:30",
          night: "20:30"
        }
      }
    ],
    documents: [
      {
        id: "22222222-2222-4222-8222-222222222201",
        patientId: SEED_PATIENT_IDS.lakshmi,
        docType: "discharge_summary",
        title: "Post-Discharge Cardiology Care Plan",
        fileName: "cardiology_discharge_nov12.pdf",
        recordedDate: "2026-11-12",
        doctorOrLab: "Dr. Priya Sharma, St. Mary Heart Institute",
        summaryEn: "Discharged in stable condition after cardiac monitoring. Continue blood pressure, diabetes, and blood-thinner medicines strictly on schedule. Avoid excess salt and check fasting blood sugar weekly.",
        summaryLocal: "\u0CB9\u0CC3\u0CA6\u0CAF \u0CA4\u0CAA\u0CBE\u0CB8\u0CA3\u0CC6\u0CAF \u0CA8\u0C82\u0CA4\u0CB0 \u0C86\u0CB0\u0CCB\u0C97\u0CCD\u0CAF \u0CB8\u0CCD\u0CA5\u0CBF\u0CB0\u0CB5\u0CBE\u0C97\u0CBF\u0CA6\u0CC6. \u0CB0\u0C95\u0CCD\u0CA4\u0CA6\u0CCA\u0CA4\u0CCD\u0CA4\u0CA1, \u0CB8\u0C95\u0CCD\u0C95\u0CB0\u0CC6 \u0C95\u0CBE\u0CAF\u0CBF\u0CB2\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB0\u0C95\u0CCD\u0CA4 \u0CA4\u0CC6\u0CB3\u0CC1\u0CB5\u0CBE\u0C97\u0CBF\u0CB8\u0CC1\u0CB5 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CAE\u0CAF\u0C95\u0CCD\u0C95\u0CC6 \u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CBF. \u0C89\u0CAA\u0CCD\u0CAA\u0CA8\u0CCD\u0CA8\u0CC1 \u0C95\u0CA1\u0CBF\u0CAE\u0CC6 \u0CAE\u0CBE\u0CA1\u0CBF \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB5\u0CBE\u0CB0\u0C95\u0CCD\u0C95\u0CCA\u0CAE\u0CCD\u0CAE\u0CC6 \u0CB8\u0C95\u0CCD\u0C95\u0CB0\u0CC6 \u0CAA\u0CB0\u0CC0\u0C95\u0CCD\u0CB7\u0CC6 \u0CAE\u0CBE\u0CA1\u0CBF\u0CB8\u0CBF.",
        flaggedMarkers: [
          {
            name: "Discharge BP",
            value: "132/82 mmHg",
            referenceRange: "< 130/80 mmHg",
            status: "borderline",
            simpleMeaningEn: "Blood pressure is nearly controlled; keep taking morning tablet regularly.",
            simpleMeaningLocal: "\u0CB0\u0C95\u0CCD\u0CA4\u0CA6\u0CCA\u0CA4\u0CCD\u0CA4\u0CA1 \u0CAC\u0CB9\u0CC1\u0CA4\u0CC7\u0C95 \u0CA8\u0CBF\u0CAF\u0C82\u0CA4\u0CCD\u0CB0\u0CA3\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF\u0CA6\u0CC6; \u0CAC\u0CC6\u0CB3\u0C97\u0CBF\u0CA8 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA4\u0CAA\u0CCD\u0CAA\u0CA6\u0CC6 \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CBF."
          }
        ],
        isVerified: true
      },
      {
        id: "22222222-2222-4222-8222-222222222202",
        patientId: SEED_PATIENT_IDS.lakshmi,
        docType: "lab_report",
        title: "Quarterly Glycemic & Lipid Panel",
        fileName: "apollo_diagnostics_nov22.pdf",
        recordedDate: "2026-11-22",
        doctorOrLab: "Metropolis Diagnostics, Indiranagar",
        summaryEn: "HbA1c has improved from 8.4% to 7.6% over 3 months, though still slightly above the 7.0% target. LDL cholesterol is elevated at 138 mg/dL, so the night statin dose remains essential.",
        summaryLocal: "\u0C95\u0CB3\u0CC6\u0CA6 3 \u0CA4\u0CBF\u0C82\u0C97\u0CB3\u0CB2\u0CCD\u0CB2\u0CBF HbA1c 8.4% \u0CB0\u0CBF\u0C82\u0CA6 7.6% \u0C95\u0CCD\u0C95\u0CC6 \u0CB8\u0CC1\u0CA7\u0CBE\u0CB0\u0CBF\u0CB8\u0CBF\u0CA6\u0CC6, \u0C86\u0CA6\u0CB0\u0CC6 \u0C87\u0CA8\u0CCD\u0CA8\u0CC2 \u0C97\u0CC1\u0CB0\u0CBF \u0CAE\u0C9F\u0CCD\u0C9F\u0C95\u0CCD\u0C95\u0CBF\u0C82\u0CA4 \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0CB9\u0CC6\u0C9A\u0CCD\u0C9A\u0CBF\u0CA6\u0CC6. \u0C95\u0CCA\u0CB2\u0CC6\u0CB8\u0CCD\u0C9F\u0CCD\u0CB0\u0CBE\u0CB2\u0CCD 138 \u0C87\u0CB0\u0CC1\u0CB5\u0CC1\u0CA6\u0CB0\u0CBF\u0C82\u0CA6 \u0CB0\u0CBE\u0CA4\u0CCD\u0CB0\u0CBF\u0CAF \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6 \u0CAC\u0CB9\u0CB3 \u0CAE\u0CC1\u0C96\u0CCD\u0CAF.",
        flaggedMarkers: [
          {
            name: "HbA1c",
            value: "7.6%",
            referenceRange: "4.0% - 5.6% (Target <7.0%)",
            status: "high",
            simpleMeaningEn: "3-month average blood sugar is trending down nicely, keep meal timing steady.",
            simpleMeaningLocal: "3 \u0CA4\u0CBF\u0C82\u0C97\u0CB3 \u0CB8\u0CB0\u0CBE\u0CB8\u0CB0\u0CBF \u0CB8\u0C95\u0CCD\u0C95\u0CB0\u0CC6 \u0CAA\u0CCD\u0CB0\u0CAE\u0CBE\u0CA3 \u0C95\u0CA1\u0CBF\u0CAE\u0CC6\u0CAF\u0CBE\u0C97\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CC6, \u0C8A\u0C9F\u0CA6 \u0CB8\u0CAE\u0CAF\u0CB5\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA8\u0CBF\u0CAF\u0CAE\u0CBF\u0CA4\u0CB5\u0CBE\u0C97\u0CBF \u0C87\u0C9F\u0CCD\u0C9F\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CBF."
          },
          {
            name: "LDL Cholesterol",
            value: "138 mg/dL",
            referenceRange: "< 100 mg/dL",
            status: "high",
            simpleMeaningEn: "Bad cholesterol is above target; take Atorvastatin every night after dinner.",
            simpleMeaningLocal: "\u0C95\u0CCA\u0CB2\u0CC6\u0CB8\u0CCD\u0C9F\u0CCD\u0CB0\u0CBE\u0CB2\u0CCD \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0CB9\u0CC6\u0C9A\u0CCD\u0C9A\u0CBE\u0C97\u0CBF\u0CA6\u0CC6; \u0CAA\u0CCD\u0CB0\u0CA4\u0CBF\u0CA6\u0CBF\u0CA8 \u0CB0\u0CBE\u0CA4\u0CCD\u0CB0\u0CBF \u0C8A\u0C9F\u0CA6 \u0CA8\u0C82\u0CA4\u0CB0 \u0C85\u0C9F\u0CCA\u0CB0\u0CCD\u0CB5\u0CBE\u0CB8\u0CCD\u0C9F\u0CBE\u0C9F\u0CBF\u0CA8\u0CCD \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6 \u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0CB3\u0CCD\u0CB3\u0CBF."
          },
          {
            name: "Serum Creatinine",
            value: "0.92 mg/dL",
            referenceRange: "0.60 - 1.10 mg/dL",
            status: "normal",
            simpleMeaningEn: "Kidney filtration function is completely normal.",
            simpleMeaningLocal: "\u0CAE\u0CC2\u0CA4\u0CCD\u0CB0\u0CAA\u0CBF\u0C82\u0CA1\u0CA6 \u0C95\u0CBE\u0CB0\u0CCD\u0CAF\u0C95\u0CCD\u0CB7\u0CAE\u0CA4\u0CC6 \u0CB8\u0C82\u0CAA\u0CC2\u0CB0\u0CCD\u0CA3\u0CB5\u0CBE\u0C97\u0CBF \u0CB8\u0CB9\u0C9C\u0CB5\u0CBE\u0C97\u0CBF\u0CA6\u0CC6."
          }
        ],
        isVerified: true
      },
      {
        id: "22222222-2222-4222-8222-222222222203",
        patientId: SEED_PATIENT_IDS.lakshmi,
        docType: "prescription",
        title: "Follow-up Outpatient Prescription",
        fileName: "rx_dr_sharma_nov24.jpg",
        recordedDate: "2026-11-24",
        doctorOrLab: "Dr. Priya Sharma, MD",
        summaryEn: "Four daily medications across Morning, Afternoon, and Night compartments: Metformin 500mg (morning & night after food), Telmisartan 40mg (morning before food), Clopidogrel 75mg (afternoon after lunch), and Atorvastatin 20mg (night after dinner).",
        summaryLocal: "\u0CA6\u0CBF\u0CA8\u0C95\u0CCD\u0C95\u0CC6 \u0CA8\u0CBE\u0CB2\u0CCD\u0C95\u0CC1 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0\u0CC6\u0C97\u0CB3\u0CC1: \u0CAC\u0CC6\u0CB3\u0C97\u0CCD\u0C97\u0CC6 \u0C8A\u0C9F\u0C95\u0CCD\u0C95\u0CC6 \u0CAE\u0CCA\u0CA6\u0CB2\u0CC1 \u0C9F\u0CC6\u0CB2\u0CCD\u0CAE\u0CBF\u0CB8\u0CBE\u0CB0\u0CCD\u0C9F\u0CA8\u0CCD, \u0CAC\u0CC6\u0CB3\u0C97\u0CCD\u0C97\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB0\u0CBE\u0CA4\u0CCD\u0CB0\u0CBF \u0C8A\u0C9F\u0CA6 \u0CA8\u0C82\u0CA4\u0CB0 \u0CAE\u0CC6\u0C9F\u0CCD\u200C\u0CAB\u0CBE\u0CB0\u0CCD\u0CAE\u0CBF\u0CA8\u0CCD, \u0CAE\u0CA7\u0CCD\u0CAF\u0CBE\u0CB9\u0CCD\u0CA8 \u0C8A\u0C9F\u0CA6 \u0CA8\u0C82\u0CA4\u0CB0 \u0C95\u0CCD\u0CB2\u0CCB\u0CAA\u0CBF\u0CA1\u0CCB\u0C97\u0CCD\u0CB0\u0CC6\u0CB2\u0CCD, \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB0\u0CBE\u0CA4\u0CCD\u0CB0\u0CBF \u0C8A\u0C9F\u0CA6 \u0CA8\u0C82\u0CA4\u0CB0 \u0C85\u0C9F\u0CCA\u0CB0\u0CCD\u0CB5\u0CBE\u0CB8\u0CCD\u0C9F\u0CBE\u0C9F\u0CBF\u0CA8\u0CCD.",
        flaggedMarkers: [],
        isVerified: true
      },
      {
        id: "22222222-2222-4222-8222-222222222204",
        patientId: SEED_PATIENT_IDS.ramesh,
        docType: "lab_report",
        title: "Renal & Blood Pressure Review",
        fileName: "ramesh_renal_panel_nov20.pdf",
        recordedDate: "2026-11-20",
        doctorOrLab: "SRL Diagnostics, Pune",
        summaryEn: "Serum creatinine is mildly elevated at 1.45 mg/dL and potassium is at the upper limit (5.0 mEq/L). Continue low-potassium diet and morning antihypertensive dose.",
        summaryLocal: "\u0915\u094D\u0930\u093F\u090F\u091F\u093F\u0928\u093F\u0928 1.45 mg/dL \u0925\u094B\u0921\u093C\u093E \u092C\u0922\u093C\u093E \u0939\u0941\u0906 \u0939\u0948 \u0914\u0930 \u092A\u094B\u091F\u0947\u0936\u093F\u092F\u092E \u0938\u093E\u092E\u093E\u0928\u094D\u092F \u0938\u0940\u092E\u093E \u0915\u0947 \u090A\u092A\u0930\u0940 \u0938\u094D\u0924\u0930 \u092A\u0930 \u0939\u0948\u0964 \u0915\u092E \u0928\u092E\u0915 \u0914\u0930 \u0915\u092E \u092A\u094B\u091F\u0947\u0936\u093F\u092F\u092E \u0935\u093E\u0932\u093E \u092D\u094B\u091C\u0928 \u0932\u0947\u0902 \u0924\u0925\u093E \u0938\u0941\u092C\u0939 \u0915\u0940 \u092C\u0940\u092A\u0940 \u0915\u0940 \u0926\u0935\u093E \u0938\u092E\u092F \u092A\u0930 \u0932\u0947\u0902\u0964",
        flaggedMarkers: [
          {
            name: "Serum Creatinine",
            value: "1.45 mg/dL",
            referenceRange: "0.70 - 1.25 mg/dL",
            status: "borderline",
            simpleMeaningEn: "Mild kidney strain; stay hydrated as advised and avoid painkillers.",
            simpleMeaningLocal: "\u0915\u093F\u0921\u0928\u0940 \u092A\u0930 \u0939\u0932\u094D\u0915\u093E \u0926\u092C\u093E\u0935 \u0939\u0948; \u0921\u0949\u0915\u094D\u091F\u0930 \u0915\u0940 \u0938\u0932\u093E\u0939 \u0905\u0928\u0941\u0938\u093E\u0930 \u092A\u093E\u0928\u0940 \u092A\u093F\u090F\u0902 \u0914\u0930 \u092C\u093F\u0928\u093E \u092A\u0942\u091B\u0947 \u0926\u0930\u094D\u0926 \u0915\u0940 \u0917\u094B\u0932\u0940 \u0928 \u0932\u0947\u0902\u0964"
          },
          {
            name: "Serum Potassium",
            value: "5.0 mEq/L",
            referenceRange: "3.5 - 5.1 mEq/L",
            status: "normal",
            simpleMeaningEn: "Within normal limit, avoid excess coconut water or bananas.",
            simpleMeaningLocal: "\u0938\u0940\u092E\u093E \u0915\u0947 \u092D\u0940\u0924\u0930 \u0939\u0948, \u0928\u093E\u0930\u093F\u092F\u0932 \u092A\u093E\u0928\u0940 \u0914\u0930 \u0915\u0947\u0932\u093E \u0938\u0940\u092E\u093F\u0924 \u092E\u093E\u0924\u094D\u0930\u093E \u092E\u0947\u0902 \u0932\u0947\u0902\u0964"
          }
        ],
        isVerified: true
      }
    ],
    medications: [
      {
        id: "33333333-3333-4333-8333-333333333301",
        patientId: SEED_PATIENT_IDS.lakshmi,
        documentId: "22222222-2222-4222-8222-222222222203",
        name: "Telmisartan 40 mg",
        dosage: "1 tablet",
        slot: "morning",
        mealTiming: "before_food",
        durationDays: 60,
        purposeSimple: "Controls morning blood pressure and protects the heart",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333302",
        patientId: SEED_PATIENT_IDS.lakshmi,
        documentId: "22222222-2222-4222-8222-222222222203",
        name: "Metformin SR 500 mg",
        dosage: "1 tablet",
        slot: "morning",
        mealTiming: "after_food",
        durationDays: 60,
        purposeSimple: "Keeps daily blood sugar levels steady",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333303",
        patientId: SEED_PATIENT_IDS.lakshmi,
        documentId: "22222222-2222-4222-8222-222222222203",
        name: "Clopidogrel 75 mg",
        dosage: "1 tablet",
        slot: "afternoon",
        mealTiming: "after_food",
        durationDays: 90,
        purposeSimple: "Keeps blood flowing smoothly after cardiac procedure",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333304",
        patientId: SEED_PATIENT_IDS.lakshmi,
        documentId: "22222222-2222-4222-8222-222222222203",
        name: "Atorvastatin 20 mg",
        dosage: "1 tablet",
        slot: "night",
        mealTiming: "after_food",
        durationDays: 60,
        purposeSimple: "Lowers LDL cholesterol overnight",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333305",
        patientId: SEED_PATIENT_IDS.lakshmi,
        documentId: "22222222-2222-4222-8222-222222222203",
        name: "Metformin SR 500 mg",
        dosage: "1 tablet",
        slot: "night",
        mealTiming: "after_food",
        durationDays: 60,
        purposeSimple: "Overnight blood sugar control",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333306",
        patientId: SEED_PATIENT_IDS.ramesh,
        documentId: "22222222-2222-4222-8222-222222222204",
        name: "Amlodipine 5 mg",
        dosage: "1 tablet",
        slot: "morning",
        mealTiming: "after_food",
        durationDays: 30,
        purposeSimple: "Blood pressure control",
        isActive: true
      },
      {
        id: "33333333-3333-4333-8333-333333333307",
        patientId: SEED_PATIENT_IDS.ramesh,
        documentId: "22222222-2222-4222-8222-222222222204",
        name: "Sodium Bicarbonate 500 mg",
        dosage: "1 tablet",
        slot: "night",
        mealTiming: "after_food",
        durationDays: 30,
        purposeSimple: "Supports kidney acid-base balance",
        isActive: true
      }
    ],
    adherenceLogs: [
      {
        id: "44444444-4444-4444-8444-444444444401",
        patientId: SEED_PATIENT_IDS.lakshmi,
        doseDate: today,
        slot: "morning",
        scheduledTime: "08:00",
        takenAt: `${today}T08:07:14+05:30`,
        status: "taken",
        source: "esp32_reed"
      },
      {
        id: "44444444-4444-4444-8444-444444444402",
        patientId: SEED_PATIENT_IDS.lakshmi,
        doseDate: today,
        slot: "afternoon",
        scheduledTime: "13:00",
        takenAt: null,
        status: "pending",
        source: "scheduled"
      },
      {
        id: "44444444-4444-4444-8444-444444444403",
        patientId: SEED_PATIENT_IDS.lakshmi,
        doseDate: today,
        slot: "night",
        scheduledTime: "20:00",
        takenAt: null,
        status: "pending",
        source: "scheduled"
      },
      {
        id: "44444444-4444-4444-8444-444444444404",
        patientId: SEED_PATIENT_IDS.ramesh,
        doseDate: today,
        slot: "morning",
        scheduledTime: "07:30",
        takenAt: `${today}T07:41:02+05:30`,
        status: "taken",
        source: "esp32_reed"
      },
      {
        id: "44444444-4444-4444-8444-444444444405",
        patientId: SEED_PATIENT_IDS.ramesh,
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
        patientId: SEED_PATIENT_IDS.lakshmi,
        alertType: "critical_lab",
        title: "LDL Cholesterol Above Target",
        message: "Quarterly panel recorded LDL at 138 mg/dL (Target <100). Verify night Atorvastatin lid opening.",
        createdAt: "2026-11-22T10:30:00+05:30",
        isRead: false
      },
      {
        id: "55555555-5555-4555-8555-555555555502",
        patientId: SEED_PATIENT_IDS.ramesh,
        alertType: "missed_dose",
        title: "Previous Night Lid Not Opened",
        message: "Pillbox-002 night compartment did not detect a reed-switch opening within the 45-minute grace window.",
        createdAt: "2026-11-26T21:18:00+05:30",
        isRead: false
      }
    ],
    biomarkerTrends: {
      [SEED_PATIENT_IDS.lakshmi]: [
        { month: "Aug", hba1c: 8.4, systolicBp: 146, ldl: 158 },
        { month: "Sep", hba1c: 8.1, systolicBp: 140, ldl: 151 },
        { month: "Oct", hba1c: 7.8, systolicBp: 134, ldl: 144 },
        { month: "Nov", hba1c: 7.6, systolicBp: 132, ldl: 138 }
      ],
      [SEED_PATIENT_IDS.ramesh]: [
        { month: "Aug", hba1c: 6.4, systolicBp: 152, ldl: 122 },
        { month: "Sep", hba1c: 6.3, systolicBp: 144, ldl: 118 },
        { month: "Oct", hba1c: 6.2, systolicBp: 138, ldl: 112 },
        { month: "Nov", hba1c: 6.2, systolicBp: 134, ldl: 109 }
      ]
    },
    weeklyAdherence: {
      [SEED_PATIENT_IDS.lakshmi]: [
        { day: "Mon", rate: 100 },
        { day: "Tue", rate: 100 },
        { day: "Wed", rate: 67 },
        { day: "Thu", rate: 100 },
        { day: "Fri", rate: 100 },
        { day: "Sat", rate: 67 },
        { day: "Sun", rate: 100 }
      ],
      [SEED_PATIENT_IDS.ramesh]: [
        { day: "Mon", rate: 100 },
        { day: "Tue", rate: 50 },
        { day: "Wed", rate: 100 },
        { day: "Thu", rate: 100 },
        { day: "Fri", rate: 100 },
        { day: "Sat", rate: 50 },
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
    const [{ data: dbDocs }, { data: dbMeds }, { data: dbLogs }, { data: dbAlerts }] = await Promise.all([
      supabaseAdmin.from("vault_documents").select("*").order("recorded_date", { ascending: false }),
      supabaseAdmin.from("medications").select("*"),
      supabaseAdmin.from("adherence_logs").select("*"),
      supabaseAdmin.from("care_alerts").select("*").order("created_at", { ascending: false })
    ]);
    const seedDefaults = createInitialClinicalState();
    state.patients = existingPatients.map((row) => {
      const fallback = seedDefaults.patients.find((p) => p.id === row.id) ?? seedDefaults.patients[0];
      return {
        ...fallback,
        id: row.id,
        fullName: row.full_name ?? fallback.fullName,
        age: row.age ?? fallback.age,
        preferredLanguage: isValidLanguage(row.preferred_language) ? row.preferred_language : fallback.preferredLanguage,
        deviceId: row.device_id ?? fallback.deviceId,
        slotTimes: {
          morning: String(row.morning_time || "08:00").slice(0, 5),
          afternoon: String(row.afternoon_time || "13:00").slice(0, 5),
          night: String(row.night_time || "20:00").slice(0, 5)
        }
      };
    });
    if (dbDocs && dbDocs.length > 0) {
      state.documents = dbDocs.map((d) => {
        const meta = d.extracted_raw ?? {};
        const fallback = seedDefaults.documents.find((s) => s.id === d.id);
        return {
          id: d.id,
          patientId: d.patient_id,
          docType: d.doc_type,
          title: meta.title || fallback?.title || `${d.doc_type} Record`,
          fileName: meta.fileName || String(d.file_path).split("/").pop() || "document",
          recordedDate: d.recorded_date,
          doctorOrLab: meta.doctorOrLab || fallback?.doctorOrLab || "Health Vault",
          summaryEn: d.plain_summary_en || "",
          summaryLocal: d.plain_summary_local || "",
          flaggedMarkers: Array.isArray(d.flagged_markers) ? d.flagged_markers : [],
          isVerified: Boolean(d.is_verified)
        };
      });
    }
    if (dbMeds && dbMeds.length > 0) {
      state.medications = dbMeds.map((m) => {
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
      state.adherenceLogs = dbLogs.map((l) => ({
        id: l.id,
        patientId: l.patient_id,
        doseDate: l.dose_date,
        slot: isValidSlot(l.slot) ? l.slot : "morning",
        scheduledTime: String(l.scheduled_at || "").slice(11, 16) || "08:00",
        takenAt: l.taken_at,
        status: l.status,
        source: l.source ?? "scheduled"
      }));
    }
    if (dbAlerts && dbAlerts.length > 0) {
      state.alerts = dbAlerts.map((a) => {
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
    if (!state.biomarkerTrends[SEED_PATIENT_IDS.lakshmi]) {
      state.biomarkerTrends = seedDefaults.biomarkerTrends;
      state.weeklyAdherence = seedDefaults.weeklyAdherence;
    }
    return { ok: true, detail: `Hydrated ${state.patients.length} patients from Supabase` };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : "Supabase sync failed" };
  }
}
async function syncExternalSupabaseUpdates() {
  if (!supabaseAdmin) return;
  try {
    const [{ data: dbLogs, error: lErr }, { data: dbAlerts, error: aErr }] = await Promise.all([
      supabaseAdmin.from("adherence_logs").select("*"),
      supabaseAdmin.from("care_alerts").select("*").order("created_at", { ascending: false })
    ]);
    let changed = false;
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
  app2.use(express.json({ limit: "15mb" }));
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
    if (process.env.VERCEL && supabaseAdmin) {
      await syncExternalSupabaseUpdates();
    }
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
      age: Number(age) > 0 ? Number(age) : 65,
      gender: String(gender || "Female"),
      conditionSummary: String(conditionSummary || "Post-Discharge Recovery"),
      preferredLanguage: lang,
      avatarUrl: String(gender).toLowerCase() === "male" ? "/src/assets/images/patient_ramesh_avatar_1795849523946.jpg" : "/src/assets/images/patient_lakshmi_avatar_1795849523015.jpg",
      attendingDoctor: String(attendingDoctor || "Dr. Priya Sharma, MD"),
      attendingHospital: "St. Mary Heart Institute, Bengaluru",
      doctorAvatarUrl: "/src/assets/images/doctor_meera_avatar_1795849523787.jpg",
      caregiverName: String(caregiverName || "Family Caregiver"),
      caregiverRelation: String(caregiverRelation || "Family"),
      deviceId,
      lastDischargeDate: today,
      slotTimes: {
        morning: "08:00",
        afternoon: "13:00",
        night: "20:00"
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
    if (!geminiClient) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured. Please check Settings > Secrets."
      });
      return;
    }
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
    try {
      const prompt = `You are a careful clinical assistant helping elderly non-English-speaking patients and their family caregivers.
Analyze the attached medical document (${cleanDocType}).
1. Write a clear, reassuring plain-language summary in English (2-3 sentences).
2. Write the same reassuring plain-language summary in ${LANGUAGE_LABELS[lang]} at a 6th-grade reading level so an elderly patient understands it easily.
3. Extract any lab biomarkers with their value, normal reference range, status ("normal", "borderline", or "high"), and simple 1-sentence explanations in both English and ${LANGUAGE_LABELS[lang]}.
4. Extract every medication mentioned. If a medicine is prescribed twice daily (like 1-0-1) or thrice daily (1-1-1), emit separate entries for each slot ("morning", "afternoon", "night"). Specify meal timing ("before_food", "after_food", or "anytime") and simple purpose.`;
      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            { inlineData: { mimeType, data: String(base64Data) } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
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
      const parsed = JSON.parse((response.text ?? "{}").trim());
      const docId = crypto.randomUUID();
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const safeName = String(fileName || "uploaded_record").replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${patientId}/${Date.now()}_${safeName}`;
      if (supabaseAdmin) {
        const fileBytes = Buffer.from(String(base64Data), "base64");
        await supabaseAdmin.storage.from("health-vault").upload(storagePath, fileBytes, { contentType: mimeType, upsert: true });
      }
      const newDoc = {
        id: docId,
        patientId,
        docType: cleanDocType,
        title: parsed.title || `${cleanDocType.replace("_", " ")} Upload`,
        fileName: safeName,
        recordedDate: today,
        doctorOrLab: parsed.doctorOrLab || "Uploaded Record",
        summaryEn: parsed.summaryEn || "Document parsed and ready for caregiver review.",
        summaryLocal: parsed.summaryLocal || parsed.summaryEn || "",
        flaggedMarkers: Array.isArray(parsed.flaggedMarkers) ? parsed.flaggedMarkers : [],
        isVerified: false,
        previewDataUrl: mimeType.startsWith("image/") ? `data:${mimeType};base64,${base64Data}` : void 0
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
            fileName: newDoc.fileName
          },
          is_verified: false,
          recorded_date: today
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
              is_active: false
            }))
          );
        }
      }
      state.documents.unshift(newDoc);
      state.medications.push(...draftMeds);
      state.alerts.unshift({
        id: crypto.randomUUID(),
        patientId,
        alertType: "verification_needed",
        title: "Review Extracted Record Before Pillbox Sync",
        message: `${newDoc.title} extracted ${draftMeds.length} medication slot(s). Confirm schedule to sync with ${patient.deviceId}.`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        isRead: false
      });
      broadcastUpdate("state_sync", state);
      res.json({ document: newDoc, medications: draftMeds });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to parse document";
      res.status(500).json({ error: msg });
    }
  });
  app2.post("/api/records/:docId/verify", async (req, res) => {
    const { docId } = req.params;
    const { medications: editedMeds } = req.body ?? {};
    const doc = state.documents.find((d) => d.id === docId);
    if (!doc) {
      res.status(404).json({ error: "Document not found." });
      return;
    }
    doc.isVerified = true;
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
      const activeSlots = new Set(
        state.medications.filter((m) => m.patientId === patient.id && m.isActive).map((m) => m.slot)
      );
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
  app2.post("/api/voice/ask", async (req, res) => {
    if (!geminiClient) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured. Please check Settings > Secrets."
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
    let engineLabel = "Gemini Multimodal";
    try {
      if (audioBase64 && !transcript) {
        const sarvamKey2 = process.env.SARVAM_API_KEY;
        if (sarvamKey2) {
          const audioBuffer = Buffer.from(String(audioBase64), "base64");
          const form = new FormData();
          form.append(
            "file",
            new Blob([audioBuffer], { type: audioMimeType || "audio/webm" }),
            "voice.webm"
          );
          form.append("model", "saaras:v4");
          form.append("mode", "transcribe");
          form.append("language_code", SARVAM_LANG_MAP[lang]);
          const sttRes = await fetch("https://api.sarvam.ai/speech-to-text", {
            method: "POST",
            headers: { "api-subscription-key": sarvamKey2 },
            body: form
          });
          if (sttRes.ok) {
            const sttData = await sttRes.json();
            transcript = (sttData.transcript || "").trim();
            if (transcript) engineLabel = "Sarvam AI (Saaras + Bulbul)";
          } else {
            console.warn("Sarvam STT status:", sttRes.status, await sttRes.text());
          }
        }
        if (!transcript) {
          const sttResponse = await geminiClient.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: String(audioMimeType || "audio/webm"),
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
      const answerResponse = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: groundingPrompt
      });
      const replyText = (answerResponse.text ?? "").trim();
      let replyAudioBase64 = null;
      let replyAudioMime = null;
      const sarvamKey = process.env.SARVAM_API_KEY;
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
              engineLabel = "Sarvam AI (Bulbul v3) + Gemini";
            }
          } else {
            console.warn("Sarvam TTS status:", ttsRes.status, await ttsRes.text());
          }
        } catch (e) {
          console.warn("Sarvam TTS request error:", e);
        }
      }
      if (!replyAudioBase64 && replyText) {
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
    const { slot, source } = req.body ?? {};
    if (!isValidSlot(slot)) {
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
    let log = state.adherenceLogs.find(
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
    if (supabaseAdmin) {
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
    broadcastUpdate("state_sync", state);
    res.json({ ok: true, log });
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
  return app2;
}

// server/vercel-entry.ts
var app = createApiApp();
async function handler(req, res) {
  try {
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
