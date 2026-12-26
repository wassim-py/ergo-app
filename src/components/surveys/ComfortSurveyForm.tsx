'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppSettings } from '@/i18n/LocaleProvider';

export function ComfortSurveyForm({
  assetCode,
  cohortId,
}: {
  assetCode: string;
  cohortId?: string;
}) {
  const { locale } = useAppSettings();
  const isAr = locale === 'ar';

  const [respondentType, setRespondentType] = useState<'TEACHER' | 'STUDENT'>('TEACHER');
  const [backPainScore, setBackPainScore] = useState(1);
  const [footContactOk, setFootContactOk] = useState(true);
  const [deskHeightFeel, setDeskHeightFeel] = useState<'TOO_LOW' | 'COMFORTABLE' | 'TOO_HIGH'>('COMFORTABLE');
  const [defectReported, setDefectReported] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function submitSurvey(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetCode,
        cohortId,
        respondentType,
        backPainScore,
        footContactOk,
        deskHeightFeel,
        defectReported,
        notes,
      }),
    });
    if (res.ok) setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="p-4 rounded-lg bg-ergo-soft text-ergo text-sm flex items-center gap-2.5">
        <CheckCircle2 className="w-5 h-5 shrink-0" />
        <span>
          {isAr
            ? 'تم تسجيل استبيان الراحة القوامية بنجاح.'
            : '90-day ergonomic comfort feedback recorded successfully!'}
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={submitSurvey} className="space-y-4 text-xs">
      <h2 className="font-semibold text-sm text-ink-primary">
        {isAr
          ? 'استبيان الراحة القوامية بعد 90 يوماً'
          : '90-Day Ergonomic Comfort Check-In'}
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-ink-secondary mb-1">
            {isAr ? 'المجيب' : 'Respondent'}
          </label>
          <select
            value={respondentType}
            onChange={(e) => setRespondentType(e.target.value as 'TEACHER' | 'STUDENT')}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
          >
            <option value="TEACHER">{isAr ? 'الأستاذ' : 'Teacher'}</option>
            <option value="STUDENT">{isAr ? 'التلميذ' : 'Student'}</option>
          </select>
        </div>
        <div>
          <label className="block text-ink-secondary mb-1">
            {isAr ? 'انزعاج الظهر (1–5)' : 'Back Discomfort (1–5)'}
          </label>
          <select
            value={backPainScore}
            onChange={(e) => setBackPainScore(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono"
          >
            <option value={1}>{isAr ? '1 — لا يوجد ألم' : '1 — No discomfort'}</option>
            <option value={2}>{isAr ? '2 — خفيف' : '2 — Mild'}</option>
            <option value={3}>{isAr ? '3 — متوسط' : '3 — Moderate'}</option>
            <option value={4}>{isAr ? '4 — ملحوظ' : '4 — Noticeable'}</option>
            <option value={5}>{isAr ? '5 — شديد' : '5 — Severe'}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-ink-secondary mb-1">
            {isAr ? 'تقييم ارتفاع الطاولة' : 'Desk Height Feel'}
          </label>
          <select
            value={deskHeightFeel}
            onChange={(e) => setDeskHeightFeel(e.target.value as 'TOO_LOW' | 'COMFORTABLE' | 'TOO_HIGH')}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
          >
            <option value="COMFORTABLE">{isAr ? 'مريح ومناسب' : 'Comfortable'}</option>
            <option value="TOO_LOW">{isAr ? 'منخفضة جداً' : 'Too Low'}</option>
            <option value="TOO_HIGH">{isAr ? 'مرتفعة جداً' : 'Too High'}</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-1.5 pb-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={footContactOk}
              onChange={(e) => setFootContactOk(e.target.checked)}
            />
            <span>{isAr ? 'القدمان مستقرتان على الأرض' : 'Feet flat on floor'}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={defectReported}
              onChange={(e) => setDefectReported(e.target.checked)}
            />
            <span>{isAr ? 'وجود عطب هيكلي' : 'Structural defect reported'}</span>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-ink-secondary mb-1">
          {isAr ? 'ملاحظات إضافية' : 'Notes'}
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={isAr ? 'ملاحظات اختيارية حول الراحة داخل القسم...' : 'Optional classroom feedback...'}
          className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
        />
      </div>

      <button
        type="submit"
        className="w-full py-2.5 rounded-lg bg-ergo text-white font-medium text-xs active:scale-[0.98]"
      >
        {isAr ? 'إرسال تقييم الراحة' : 'Submit Comfort Report'}
      </button>
    </form>
  );
}
