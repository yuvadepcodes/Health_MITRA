import type { DoseSlot, LanguageCode, MealTiming } from '../types';

export const LANG_NAMES: Record<LanguageCode, string> = {
  kn: 'ಕನ್ನಡ',
  hi: 'हिन्दी',
  en: 'English',
};

export const LANG_FULL_NAMES: Record<LanguageCode, string> = {
  kn: 'Kannada',
  hi: 'Hindi',
  en: 'English',
};

export const PATIENT_COPY: Record<
  LanguageCode,
  {
    greeting: string;
    subtitle: string;
    todaysMedicines: string;
    askButton: string;
    listenDayButton: string;
    askHint: string;
    slots: Record<DoseSlot, string>;
    meal: Record<MealTiming, string>;
    taken: string;
    pending: string;
    missed: string;
    nothingScheduled: string;
  }
> = {
  kn: {
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'ಇಂದಿನ ನಿಮ್ಮ ಔಷಧಿಗಳ ವಿವರ ಇಲ್ಲಿದೆ',
    todaysMedicines: 'ಇಂದಿನ ಮಾತ್ರೆಗಳು',
    askButton: 'ಧ್ವನಿ ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
    listenDayButton: 'ಇಂದಿನ ವೇಳಾಪಟ್ಟಿ ಕೇಳಿ',
    askHint: 'ನಿಮ್ಮ ಮಾತ್ರೆ ಅಥವಾ ವರದಿ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ',
    slots: {
      morning: 'ಬೆಳಗ್ಗೆ',
      afternoon: 'ಮಧ್ಯಾಹ್ನ',
      night: 'ರಾತ್ರಿ',
    },
    meal: {
      before_food: 'ಊಟಕ್ಕೆ ಮುಂಚೆ',
      after_food: 'ಊಟದ ನಂತರ',
      anytime: 'ಯಾವಾಗ ಬೇಕಾದರೂ',
    },
    taken: 'ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ',
    pending: 'ತೆಗೆದುಕೊಳ್ಳಬೇಕು',
    missed: 'ತಪ್ಪಿಹೋಗಿದೆ',
    nothingScheduled: 'ಈ ಸಮಯಕ್ಕೆ ಯಾವುದೇ ಮಾತ್ರೆ ಇಲ್ಲ',
  },
  hi: {
    greeting: 'नमस्ते',
    subtitle: 'आज की आपकी दवाइयों का विवरण यहाँ है',
    todaysMedicines: 'आज की दवाइयाँ',
    askButton: 'आवाज़ से सवाल पूछें',
    listenDayButton: 'आज का शेड्यूल सुनें',
    askHint: 'अपनी दवाई या रिपोर्ट के बारे में हिन्दी में पूछें',
    slots: {
      morning: 'सुबह',
      afternoon: 'दोपहर',
      night: 'रात',
    },
    meal: {
      before_food: 'खाने से पहले',
      after_food: 'खाने के बाद',
      anytime: 'किसी भी समय',
    },
    taken: 'दवा ले ली गई',
    pending: 'दवा लेना बाकी है',
    missed: 'दवा छूट गई',
    nothingScheduled: 'इस समय कोई दवा नहीं है',
  },
  en: {
    greeting: 'Hello',
    subtitle: 'Here is your medication schedule for today',
    todaysMedicines: "Today's Medicines",
    askButton: 'Ask Health Mithra by Voice',
    listenDayButton: 'Listen to Today’s Schedule',
    askHint: 'Ask about your medicines or lab report in simple words',
    slots: {
      morning: 'Morning',
      afternoon: 'Afternoon',
      night: 'Night',
    },
    meal: {
      before_food: 'Before food',
      after_food: 'After food',
      anytime: 'Any time',
    },
    taken: 'Taken',
    pending: 'Upcoming',
    missed: 'Missed',
    nothingScheduled: 'No medicine scheduled for this slot',
  },
};

export const VOICE_SAMPLE_PROMPTS: Record<
  LanguageCode,
  { text: string; translation?: string }[]
> = {
  kn: [
    {
      text: 'ಬೆಳಗಿನ ಟೆಲ್ಮಿಸಾರ್ಟನ್ ಮಾತ್ರೆಯನ್ನು ಊಟಕ್ಕೆ ಮುಂಚೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕಾ?',
      translation: 'Should I take the morning Telmisartan tablet before food?',
    },
    {
      text: 'ನನ್ನ ಇತ್ತೀಚಿನ HbA1c ಮತ್ತು ಕೊಲೆಸ್ಟ್ರಾಲ್ ವರದಿ ಏನು ಹೇಳುತ್ತದೆ?',
      translation: 'What do my latest HbA1c and cholesterol reports show?',
    },
    {
      text: 'ಇಂದು ಮಧ್ಯಾಹ್ನ ನಾನು ಯಾವ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು?',
      translation: 'Which tablet should I take this afternoon?',
    },
  ],
  hi: [
    {
      text: 'क्या मुझे सुबह की गोली खाने से पहले लेनी है?',
      translation: 'Should I take my morning tablet before meals?',
    },
    {
      text: 'मेरी ताज़ा किडनी और शुगर रिपोर्ट में क्या आया है?',
      translation: 'What did my recent kidney and sugar report show?',
    },
    {
      text: 'आज रात को मुझे कौन-सी दवाई लेनी है?',
      translation: 'Which medicine do I need to take tonight?',
    },
  ],
  en: [
    {
      text: 'Should I take my morning blood pressure tablet before or after breakfast?',
    },
    {
      text: 'What did my recent HbA1c and cholesterol lab report show?',
    },
    {
      text: 'Which tablet goes in the afternoon compartment today?',
    },
  ],
};

export function renderSampleClinicalDocument(kind: 'prescription' | 'lab_report'): {
  base64Data: string;
  mimeType: string;
  fileName: string;
  previewDataUrl: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcfbf8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, canvas.width, 16);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(
    kind === 'prescription' ? 'ST. MARY HEART & DIABETES CLINIC' : 'METROPOLIS CLINICAL DIAGNOSTICS',
    52,
    82
  );

  ctx.fillStyle = '#475569';
  ctx.font = '18px sans-serif';
  ctx.fillText(
    kind === 'prescription'
      ? 'Dr. Priya Sharma, MD (Cardiology) · Reg No: KMC-48219 · Indiranagar, Bengaluru'
      : 'NABL Accredited Laboratory · Report ID: MET-2026-99412 · Indiranagar, Bengaluru',
    52,
    114
  );

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 140);
  ctx.lineTo(848, 140);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Patient: Lakshmi Devi (68F)     Date: 28 Nov 2026     OPD No: 2026/8841', 52, 182);

  if (kind === 'prescription') {
    ctx.fillStyle = '#0f766e';
    ctx.font = 'italic bold 36px Georgia, serif';
    ctx.fillText('Rx', 52, 250);

    const rows = [
      ['1. Tab. Telmisartan 40 mg', '1 - 0 - 0', 'Morning before breakfast · 30 days', 'For BP control'],
      ['2. Tab. Metformin SR 500 mg', '1 - 0 - 1', 'Morning & Night after food · 30 days', 'For blood sugar'],
      ['3. Tab. Clopidogrel 75 mg', '0 - 1 - 0', 'Afternoon after lunch · 30 days', 'Cardiac antiplatelet'],
      ['4. Tab. Rosuvastatin 10 mg', '0 - 0 - 1', 'Night after dinner · 30 days', 'Lipid lowering'],
    ];

    let y = 310;
    for (const [drug, freq, note, purpose] of rows) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(drug, 56, y);
      ctx.fillStyle = '#0f766e';
      ctx.fillText(freq, 580, y);

      ctx.fillStyle = '#334155';
      ctx.font = '19px sans-serif';
      ctx.fillText(`${note}  (${purpose})`, 82, y + 34);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(56, y + 58);
      ctx.lineTo(844, y + 58);
      ctx.stroke();
      y += 112;
    }

    ctx.fillStyle = '#334155';
    ctx.font = '19px sans-serif';
    ctx.fillText('Advice: Low salt diet, brisk 20-min walk daily. Follow up after 4 weeks.', 56, 810);
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('Dr. Priya Sharma', 620, 960);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('BIOCHEMISTRY & GLYCEMIC PROFILE', 52, 240);

    const headers = ['Test Name', 'Observed Value', 'Biological Ref. Interval'];
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(52, 268, 796, 44);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(headers[0], 68, 296);
    ctx.fillText(headers[1], 420, 296);
    ctx.fillText(headers[2], 620, 296);

    const labs = [
      ['HbA1c (Glycated Hemoglobin)', '7.4 %  (High)', '4.0 - 5.6 %'],
      ['Fasting Plasma Glucose', '136 mg/dL (High)', '70 - 100 mg/dL'],
      ['LDL Cholesterol (Direct)', '132 mg/dL (High)', '< 100 mg/dL'],
      ['HDL Cholesterol', '46 mg/dL (Normal)', '> 40 mg/dL'],
      ['Serum Creatinine', '0.94 mg/dL (Normal)', '0.60 - 1.10 mg/dL'],
      ['Potassium (Serum)', '4.3 mEq/L (Normal)', '3.5 - 5.1 mEq/L'],
    ];

    let y = 354;
    for (const [test, val, ref] of labs) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '19px sans-serif';
      ctx.fillText(test, 68, y);

      ctx.fillStyle = val.includes('High') ? '#b91c1c' : '#0f172a';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(val, 420, y);

      ctx.fillStyle = '#475569';
      ctx.font = '18px monospace';
      ctx.fillText(ref, 620, y);

      ctx.strokeStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(52, y + 24);
      ctx.lineTo(848, y + 24);
      ctx.stroke();
      y += 72;
    }

    ctx.fillStyle = '#475569';
    ctx.font = '17px sans-serif';
    ctx.fillText('Reviewed by: Dr. S. Venkatesh, MD Pathology', 52, 860);
  }

  const previewDataUrl = canvas.toDataURL('image/png');
  const base64Data = previewDataUrl.split(',')[1];
  return {
    base64Data,
    mimeType: 'image/png',
    fileName: kind === 'prescription' ? 'sample_rx_lakshmi.png' : 'sample_lab_panel.png',
    previewDataUrl,
  };
}
