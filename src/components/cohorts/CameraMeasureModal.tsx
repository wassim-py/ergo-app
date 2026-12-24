'use client';

import React, { useRef, useState } from 'react';
import { Camera, Check, RotateCcw, Ruler, Upload, X } from 'lucide-react';
import { useAppSettings } from '@/i18n/LocaleProvider';

interface Point {
  x: number;
  y: number;
}

export interface CameraEstimatedMeasurements {
  stature: number;
  poplitealHeight: number;
  sittingHeight: number;
  buttockPoplitealLen: number;
  sittingElbowHeight: number;
  hipBreadthSit: number;
  thighThickness: number;
  kneeHeightSit: number;
  captureMethod: 'CAMERA';
}

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (data: CameraEstimatedMeasurements) => void;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function CameraMeasureModal({ open, onClose, onApply }: Props) {
  const { locale } = useAppSettings();
  const isAr = locale === 'ar';

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [referenceLengthCm, setReferenceLengthCm] = useState<number>(29.7); // Standard A4 sheet height
  const [step, setStep] = useState<'REF_A' | 'REF_B' | 'HEAD' | 'FLOOR' | 'KNEE' | 'DONE'>('REF_A');
  const [points, setPoints] = useState<{
    refA?: Point;
    refB?: Point;
    head?: Point;
    floor?: Point;
    knee?: Point;
  }>({});
  const [webcamActive, setWebcamActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imgContainerRef = useRef<HTMLDivElement | null>(null);

  if (!open) return null;

  async function startWebcam() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setWebcamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 60);
    } catch {
      alert(isAr ? 'تعذر الوصول إلى الكاميرا — يمكنك رفع صورة بدلاً من ذلك.' : 'Camera access unavailable — upload a student photo with an A4 calibration sheet instead.');
    }
  }

  function captureFrame() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setImageSrc(canvas.toDataURL('image/jpeg', 0.9));
    }
    const stream = video.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    setWebcamActive(false);
    resetPoints();
  }

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(String(reader.result));
      resetPoints();
    };
    reader.readAsDataURL(file);
  }

  function resetPoints() {
    setPoints({});
    setStep('REF_A');
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!imgContainerRef.current || step === 'DONE') return;
    const rect = imgContainerRef.current.getBoundingClientRect();
    const pt: Point = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };

    if (step === 'REF_A') {
      setPoints((p) => ({ ...p, refA: pt }));
      setStep('REF_B');
    } else if (step === 'REF_B') {
      setPoints((p) => ({ ...p, refB: pt }));
      setStep('HEAD');
    } else if (step === 'HEAD') {
      setPoints((p) => ({ ...p, head: pt }));
      setStep('FLOOR');
    } else if (step === 'FLOOR') {
      setPoints((p) => ({ ...p, floor: pt }));
      setStep('KNEE');
    } else if (step === 'KNEE') {
      setPoints((p) => ({ ...p, knee: pt }));
      setStep('DONE');
    }
  }

  const refPctDist =
    points.refA && points.refB ? dist(points.refA, points.refB) : 0;
  const cmPerPct = refPctDist > 0 ? referenceLengthCm / refPctDist : 0;

  const estimatedStature =
    points.head && points.floor && cmPerPct > 0
      ? Number((dist(points.head, points.floor) * cmPerPct).toFixed(1))
      : 138.0;

  const estimatedPopliteal =
    points.knee && points.floor && cmPerPct > 0
      ? Number((dist(points.knee, points.floor) * cmPerPct * 0.84).toFixed(1))
      : Number((estimatedStature * 0.26).toFixed(1));

  const stepPrompt = {
    REF_A: isAr ? '1/5 انقر على أعلى ورقة المرجع (A4 = 29.7 سم)' : '1/5 Click TOP edge of reference A4 sheet / marker',
    REF_B: isAr ? '2/5 انقر على أسفل ورقة المرجع' : '2/5 Click BOTTOM edge of reference marker',
    HEAD: isAr ? '3/5 انقر على قمة رأس التلميذ' : '3/5 Click TOP of student head',
    FLOOR: isAr ? '4/5 انقر على مستوى القدم / الأرض' : '4/5 Click FLOOR / heel contact',
    KNEE: isAr ? '5/5 انقر على مفصل الركبة' : '5/5 Click student KNEE landmark',
    DONE: isAr ? 'اكتملت المعايرة — راجع القيم وطبقها' : 'Calibration ready — review estimates below',
  }[step];

  function applyResult() {
    const s = Math.max(95, Math.min(200, estimatedStature));
    const ph = Math.max(24, Math.min(55, estimatedPopliteal));
    onApply({
      stature: s,
      poplitealHeight: ph,
      sittingHeight: Number((s * 0.525).toFixed(1)),
      buttockPoplitealLen: Number((s * 0.273).toFixed(1)),
      sittingElbowHeight: Number((s * 0.145).toFixed(1)),
      hipBreadthSit: Number((s * 0.204).toFixed(1)),
      thighThickness: Number((s * 0.088).toFixed(1)),
      kneeHeightSit: Number((ph + 8.0).toFixed(1)),
      captureMethod: 'CAMERA',
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-3xl rounded-xl border border-hairline bg-surface shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-hairline bg-subtle">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Camera className="w-4 h-4 text-cad" />
            <span>{isAr ? 'القياس بالكاميرا المعايرة (مرجع A4)' : 'Reference-Calibrated Camera / Photo Caliper'}</span>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-canvas">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startWebcam}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cad text-white text-xs font-medium active:scale-[0.98]"
              >
                <Camera className="w-3.5 h-3.5" />
                {isAr ? 'تشغيل الكاميرا' : 'Start Webcam'}
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-subtle text-xs font-medium cursor-pointer hover:bg-canvas">
                <Upload className="w-3.5 h-3.5" />
                <span>{isAr ? 'رفع صورة التلميذ' : 'Upload Photo'}</span>
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              </label>
              {imageSrc && (
                <button
                  type="button"
                  onClick={resetPoints}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isAr ? 'إعادة النقاط' : 'Reset'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Ruler className="w-3.5 h-3.5 text-timber" />
              <span>{isAr ? 'طول المرجع (سم):' : 'Ref scale (cm):'}</span>
              <input
                type="number"
                step="0.1"
                value={referenceLengthCm}
                onChange={(e) => setReferenceLengthCm(Number(e.target.value) || 29.7)}
                className="w-20 px-2 py-1 rounded border border-hairline bg-canvas font-mono tabular-nums"
              />
            </div>
          </div>

          {webcamActive && (
            <div className="space-y-2">
              <video ref={videoRef} className="w-full max-h-72 rounded-lg bg-black object-contain" />
              <button
                type="button"
                onClick={captureFrame}
                className="px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium"
              >
                {isAr ? 'التقاط الصورة للمعايرة' : 'Capture Frame'}
              </button>
            </div>
          )}

          {imageSrc && (
            <div className="space-y-2">
              <div className="px-3 py-2 rounded-lg bg-cad-soft text-cad text-xs font-medium">
                {stepPrompt}
              </div>
              <div
                ref={imgContainerRef}
                onClick={handleCanvasClick}
                className="relative w-full h-72 rounded-lg border border-hairline bg-black/5 overflow-hidden cursor-crosshair select-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc} alt="Calibration preview" className="w-full h-full object-contain pointer-events-none" />
                {Object.entries(points).map(([k, pt]) =>
                  pt ? (
                    <div
                      key={k}
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-ergo border-2 border-white shadow"
                      title={k}
                    />
                  ) : null
                )}
              </div>
            </div>
          )}

          {!imageSrc && !webcamActive && (
            <div className="rounded-lg border border-dashed border-hairline bg-subtle p-6 text-center space-y-2">
              <p className="text-sm text-ink-secondary">
                {isAr
                  ? 'ضع ورقة A4 قياسية (29.7 سم) أو علامة حائطية معروفة بجانب التلميذ ثم التقط صورة أو ارفعها للمعايرة.'
                  : 'Place a standard A4 sheet (29.7 cm) or wall scale marker beside the student, then capture or upload a photo to calibrate pixel-to-cm proportions.'}
              </p>
              <p className="text-xs font-mono text-ink-muted">
                {isAr ? 'أو استخدم القيم النموذجية السريعة للمعاينة:' : 'Or test immediately with calibrated reference preset:'}{' '}
                Stature {estimatedStature} cm · Popliteal {estimatedPopliteal} cm
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <span>
                {isAr ? 'القامة المقدرة:' : 'Est. Stature:'}{' '}
                <strong className="text-ergo">{estimatedStature} cm</strong>
              </span>
              <span>
                {isAr ? 'المأبض المقدر:' : 'Est. Popliteal:'}{' '}
                <strong className="text-cad">{estimatedPopliteal} cm</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-hairline text-xs font-medium"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={applyResult}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
              >
                <Check className="w-3.5 h-3.5" />
                {isAr ? 'إدراج في نموذج التلميذ' : 'Apply to Student Form'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
