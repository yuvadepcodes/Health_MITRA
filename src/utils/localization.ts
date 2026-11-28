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
      text: 'ಬೆಳಗ್ಗೆ ಮತ್ತು ರಾತ್ರಿ ತೆಗೆದುಕೊಳ್ಳಬೇಕಾದ ಮಾತ್ರೆಗಳು ಯಾವುವು?',
      translation: 'Which tablets should I take in the morning and at night?',
    },
    {
      text: 'ಇಂದು ಮಧ್ಯಾಹ್ನ ನಾನು ಯಾವ ಮಾತ್ರೆಯನ್ನು ಊಟದ ನಂತರ ತೆಗೆದುಕೊಳ್ಳಬೇಕು?',
      translation: 'Which tablet should I take this afternoon after food?',
    },
    {
      text: 'ನನ್ನ ಇತ್ತೀಚಿನ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಮತ್ತು ವರದಿಯ ಸಾರಾಂಶ ಏನು?',
      translation: 'What does my latest prescription and lab report say?',
    },
  ],
  hi: [
    {
      text: 'सुबह और रात को मुझे कौन-सी दवाई लेनी है?',
      translation: 'Which medicines do I need to take in the morning and at night?',
    },
    {
      text: 'दोपहर के भोजन के बाद मुझे कौन-सी गोली लेनी है?',
      translation: 'Which tablet should I take after lunch this afternoon?',
    },
    {
      text: 'मेरी ताज़ा रिपोर्ट और डॉक्टर की पर्ची क्या कहती है?',
      translation: 'What do my latest lab report and prescription say?',
    },
  ],
  en: [
    {
      text: 'Which tablets should I take in the morning and evening?',
    },
    {
      text: 'What is scheduled for my afternoon dose today?',
    },
    {
      text: 'Explain my latest prescription and lab report in simple words.',
    },
  ],
};

export async function fetchSpandanaRealPrescriptionDemo(): Promise<{
  base64Data: string;
  mimeType: string;
  fileName: string;
  previewDataUrl: string;
}> {
  const res = await fetch('/assets/aistudio/image_11986b61.png');
  if (!res.ok) {
    throw new Error('Could not load demo prescription photo.');
  }
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read demo prescription photo.'));
    reader.readAsDataURL(blob);
  });
  return {
    base64Data: dataUrl.split(',')[1] || '',
    mimeType: blob.type || 'image/png',
    fileName: 'spandana_shripad_hegde_rx.png',
    previewDataUrl: dataUrl,
  };
}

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
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(
    kind === 'prescription'
      ? 'SHRIPAD HEGDE KADAVE INSTITUTE OF MEDICAL SCIENCES'
      : 'TSS DIAGNOSTICS & PATHOLOGY LAB, SIRSI',
    52,
    82
  );

  ctx.fillStyle = '#475569';
  ctx.font = '18px sans-serif';
  ctx.fillText(
    kind === 'prescription'
      ? 'Dr. Sharada M., MBBS, DGO, MRCOG · KMC Regn No: 77402 · Sirsi, Uttara Kannada'
      : 'Shripad Hegde Kadave Institute Lab · Reg ID: P20261111031 · Sirsi, Karnataka',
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
  ctx.fillText('Patient: SPANDANA N (19Y/F)     Date: 11/11/26     ID: P20261111031', 52, 182);

  if (kind === 'prescription') {
    ctx.fillStyle = '#0f766e';
    ctx.font = 'italic bold 36px Georgia, serif';
    ctx.fillText('Rx', 52, 250);

    const rows = [
      ['1. T. Tranexa-MF (10)', '1 - 0 - 1', 'Morning & Evening after food'],
      ['2. T. Orofer-XT (30)', '0 - 0 - 1', 'Evening / Night after dinner'],
      ['3. T. Berocin-C (30)', '0 - 1 - 0', 'Afternoon after lunch'],
    ];

    let y = 310;
    for (const [drug, freq, note] of rows) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(drug, 56, y);
      ctx.fillStyle = '#0f766e';
      ctx.fillText(freq, 580, y);

      ctx.fillStyle = '#334155';
      ctx.font = '19px sans-serif';
      ctx.fillText(note, 82, y + 34);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(56, y + 58);
      ctx.lineTo(844, y + 58);
      ctx.stroke();
      y += 118;
    }

    ctx.fillStyle = '#334155';
    ctx.font = '19px sans-serif';
    ctx.fillText('Follow up as per prescription. Bring this slip during next visit.', 56, 780);
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('Dr. Sharada M.', 620, 920);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('HEMATOLOGY & HEMOGLOBIN PROFILE', 52, 240);

    const headers = ['Test Name', 'Observed Value', 'Biological Ref. Interval'];
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(52, 268, 796, 44);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(headers[0], 68, 296);
    ctx.fillText(headers[1], 420, 296);
    ctx.fillText(headers[2], 620, 296);

    const labs = [
      ['Hemoglobin (Hb)', '10.1 g/dL (Borderline)', '12.0 - 15.5 g/dL'],
      ['Serum Ferritin', '14.0 ng/mL (Borderline)', '15.0 - 150.0 ng/mL'],
      ['MCV (Mean Corpuscular Vol)', '78.4 fL (Borderline)', '80.0 - 100.0 fL'],
      ['Platelet Count', '2.45 Lakh/cumm (Normal)', '1.50 - 4.10 Lakh/cumm'],
      ['WBC Total Count', '7,200 /cumm (Normal)', '4,000 - 11,000 /cumm'],
    ];

    let y = 354;
    for (const [test, val, ref] of labs) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '19px sans-serif';
      ctx.fillText(test, 68, y);

      ctx.fillStyle = val.includes('Borderline') || val.includes('High') ? '#b45309' : '#0f172a';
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
    ctx.fillText('Reviewed by: Dr. Sharada M., MBBS, DGO, MRCOG · Sirsi', 52, 860);
  }

  const previewDataUrl = canvas.toDataURL('image/png');
  const base64Data = previewDataUrl.split(',')[1];
  return {
    base64Data,
    mimeType: 'image/png',
    fileName: kind === 'prescription' ? 'spandana_rx_sample.png' : 'spandana_cbc_lab_report.png',
    previewDataUrl,
  };
}
