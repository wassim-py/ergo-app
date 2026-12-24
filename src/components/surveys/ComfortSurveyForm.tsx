'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export function ComfortSurveyForm({
  assetCode,
  cohortId,
}: {
  assetCode: string;
  cohortId?: string;
}) {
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
        <span>90-day comfort feedback recorded! / تم تسجيل استبيان الراحة بنجاح.</span>
      </div>
    );
  }

  return (
    <form onSubmit={submitSurvey} className="space-y-4 text-xs">
      <h2 className="font-semibold text-sm text-ink-primary">
        90-Day Ergonomic Comfort Check-In / استبيان الراحة القوامية
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-ink-secondary mb-1">Respondent / المجيب</label>
          <select
            value={respondentType}
            onChange={(e) => setRespondentType(e.target.value as 'TEACHER' | 'STUDENT')}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
          >
            <option value="TEACHER">Teacher / الأستاذ</option>
            <option value="STUDENT">Student / التلميذ</option>
          </select>
        </div>
        <div>
          <label className="block text-ink-secondary mb-1">Back Discomfort (1–5)</label>
          <select
            value={backPainScore}
            onChange={(e) => setBackPainScore(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas font-mono"
          >
            <option value={1}>1 — No discomfort / لا يوجد ألم</option>
            <option value={2}>2 — Mild / خفيف</option>
            <option value={3}>3 — Moderate / متوسط</option>
            <option value={4}>4 — Noticeable / ملحوظ</option>
            <option value={5}>5 — Severe / شديد</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-ink-secondary mb-1">Desk Height Feel / ارتفاع الطاولة</label>
          <select
            value={deskHeightFeel}
            onChange={(e) => setDeskHeightFeel(e.target.value as 'TOO_LOW' | 'COMFORTABLE' | 'TOO_HIGH')}
            className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
          >
            <option value="COMFORTABLE">Comfortable / مريح</option>
            <option value="TOO_LOW">Too Low / منخفضة</option>
            <option value="TOO_HIGH">Too High / مرتفعة</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-1.5 pb-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={footContactOk}
              onChange={(e) => setFootContactOk(e.target.checked)}
            />
            <span>Feet flat on floor / القدم مستقرة</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={defectReported}
              onChange={(e) => setDefectReported(e.target.checked)}
            />
            <span>Structural defect / عطب هيكلي</span>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-ink-secondary mb-1">Notes / ملاحظات</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional classroom feedback..."
          className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas"
        />
      </div>

      <button
        type="submit"
        className="w-full py-2.5 rounded-lg bg-ergo text-white font-medium text-xs active:scale-[0.98]"
      >
        Submit Comfort Report / إرسال التقييم
      </button>
    </form>
  );
}
