import React, { useState, useRef } from 'react';
import { DrugItem, PrescriptionAIAnalysis } from '../types';
import { 
  Sparkles, 
  Upload, 
  Image as ImageIcon, 
  X, 
  CheckCircle2, 
  ShieldAlert, 
  Loader2, 
  HelpCircle,
  FileText,
  AlertTriangle,
  Lightbulb
} from 'lucide-react';

interface AIPrescriptionAssistantProps {
  drugs: DrugItem[];
  initialLetters?: string;
  initialForm?: string;
  initialDosage?: string;
  onSelectDrugByName: (name: string) => void;
}

const SAMPLE_PRESCRIPTION_LINES = [
  'Tab Farmentin 625 No 20 BD',
  'Cap Omeprazole 20 No 30 QD AC (قبل صبحانه)',
  'Syr Diphenhydramine comp 1 bot Q6H',
  'Tab Gelofen 400 No 20 PRN Q8H',
  'Tab Losartan 50 No 30 QD',
  'Amp Dexamethasone 8mg No 1 IM stat',
  'Drop Eye Tobrex 0.3% No 1 Q4H',
];

export const AIPrescriptionAssistant: React.FC<AIPrescriptionAssistantProps> = ({
  drugs,
  initialLetters = '',
  initialForm = 'all',
  initialDosage = '',
  onSelectDrugByName,
}) => {
  const [rawText, setRawText] = useState<string>(initialLetters);
  const [formHint, setFormHint] = useState<string>(initialForm);
  const [dosageHint, setDosageHint] = useState<string>(initialDosage);
  const [specialtyHint, setSpecialtyHint] = useState<string>('عمومی و اورژانس');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<PrescriptionAIAnalysis | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('لطفاً یک فایل تصویری معتبر انتخاب کنید.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      setImageBase64(res);
      setImagePreview(res);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        setImageBase64(res);
        setImagePreview(res);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearImage = () => {
    setImageBase64(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDecipher = async () => {
    if (!rawText.trim() && !imageBase64) {
      setError('لطفاً متن سطر نسخه یا تصویر دست‌خط را وارد نمایید.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/decipher-prescription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rawText: rawText.trim(),
          imageBase64: imageBase64 || undefined,
          formHint,
          dosageHint,
          specialtyHint,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'خطا در ارتباط با سرور هوش مصنوعی.');
      }

      const data: PrescriptionAIAnalysis = await res.json();
      setAnalysisResult(data);
    } catch (err: any) {
      setError(err.message || 'خطایی در تحلیل نسخه رخ داد.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-50 via-slate-50 to-purple-50 border border-indigo-200/80 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-indigo-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              دستیار هوش مصنوعی تحلیل خط و نسخه‌خوانی
            </h1>
            <p className="text-sm text-slate-600 font-medium">
              تفسیر سطور ناخوانا، اختصارات پزشکی (BD, TID, QDS, PRN)، دوز و پیشنهاد داروی منطبق بر فارماکوپه ایران
            </p>
          </div>
        </div>

        {/* Quick sample prescription lines */}
        <div className="mt-4 pt-3 border-t border-indigo-100 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-indigo-800 flex items-center gap-1 flex-shrink-0 font-bold">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            تست نمونه خط نسخه:
          </span>
          {SAMPLE_PRESCRIPTION_LINES.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => {
                setRawText(sample);
                setImageBase64(null);
                setImagePreview(null);
              }}
              className="bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-900 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 whitespace-nowrap transition-colors font-mono font-medium shadow-2xs"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        
        {/* Raw Text Input */}
        <div>
          <label className="text-sm font-bold text-slate-800 block mb-2">
            متن یا حروف خوانده‌شده از سطر نسخه (دستور و نام دارو):
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="مثال: Tab Farmentin 625 No 20 BD یا Cap Omep 20 TDS یا حروف نامفهوم مانند A..ox.. 500"
            rows={3}
            className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl p-4 text-slate-900 text-base font-mono outline-none placeholder:text-slate-400 transition-all text-left shadow-xs"
            dir="ltr"
            id="ai-prescription-text-input"
          />
        </div>

        {/* Image Upload Area */}
        <div>
          <label className="text-sm font-bold text-slate-800 block mb-2">
            یا بارگذاری تصویر دست‌خط نسخه (اختیاری):
          </label>

          {imagePreview ? (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-2 max-w-md shadow-xs">
              <img
                src={imagePreview}
                alt="تصویر نسخه"
                className="w-full max-h-60 object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
              <button
                onClick={handleClearImage}
                className="absolute top-4 left-4 p-1.5 bg-slate-900/80 hover:bg-rose-600 text-white rounded-lg transition-colors border border-slate-700 shadow-sm"
                title="حذف تصویر"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50 hover:bg-indigo-50/30 transition-all group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="ai-prescription-image-file"
              />
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 group-hover:border-indigo-300 group-hover:bg-indigo-50 flex items-center justify-center mx-auto mb-3 text-slate-500 group-hover:text-indigo-600 transition-colors shadow-2xs">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                کلیک کنید یا عکس نسخه را اینجا بکشید و رها کنید
              </p>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                فرمت‌های پشتیبانی شده: JPG, PNG, WEBP (حداکثر 10MB)
              </p>
            </div>
          )}
        </div>

        {/* Clues / Context Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
          <div>
            <label className="text-xs text-slate-700 block mb-1 font-semibold">حدس شکل دارویی:</label>
            <input
              type="text"
              value={formHint}
              onChange={(e) => setFormHint(e.target.value)}
              placeholder="مثلا قرص، کپسول، شربت"
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-xs"
            />
          </div>

          <div>
            <label className="text-xs text-slate-700 block mb-1 font-semibold">حدس دوز دارو:</label>
            <input
              type="text"
              value={dosageHint}
              onChange={(e) => setDosageHint(e.target.value)}
              placeholder="مثلا 500 یا 625"
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-xs"
            />
          </div>

          <div>
            <label className="text-xs text-slate-700 block mb-1 font-semibold">تخصص پزشک:</label>
            <input
              type="text"
              value={specialtyHint}
              onChange={(e) => setSpecialtyHint(e.target.value)}
              placeholder="مثلا عفونی، گوارش، قلب..."
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-xs"
            />
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {error && (
            <div className="text-xs text-rose-700 font-medium flex items-center gap-1.5 mr-auto bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleDecipher}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            id="start-ai-decipher-btn"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>در حال رمزگشایی و پردازش هوش مصنوعی...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>شروع رمزگشایی هوشمند نسخه</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Analysis Results Display */}
      {analysisResult && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <h2 className="text-xl font-bold text-slate-900">
                نتیجه رمزگشایی هوش مصنوعی نسخه
              </h2>
            </div>
            {analysisResult.doctorSpecialtyHypothesis && (
              <span className="bg-purple-50 text-purple-700 text-xs px-3 py-1 rounded-full border border-purple-200 font-semibold">
                تخصص محتمل پزشک: {analysisResult.doctorSpecialtyHypothesis}
              </span>
            )}
          </div>

          {/* Transcription Card */}
          <div className="bg-slate-50 border border-indigo-200 rounded-xl p-4">
            <span className="text-xs text-indigo-700 font-bold flex items-center gap-1.5 mb-1">
              <FileText className="w-4 h-4" />
              بازنویسی خط استاندارد نسخه (Transcription):
            </span>
            <p className="text-base text-slate-900 font-mono font-bold tracking-wide">
              {analysisResult.transcription}
            </p>
          </div>

          {/* Candidate Drugs */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">
              داروهای پیشنهادی به ترتیب درصد اطمینان:
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysisResult.candidateDrugs.map((candidate, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 hover:border-indigo-400 rounded-xl p-5 space-y-3 transition-all shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">
                        {candidate.drugName}
                      </h4>
                      <p className="text-xs text-emerald-700 font-semibold">
                        نام ژنریک: {candidate.genericName}
                      </p>
                    </div>
                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-bold">
                      اطمینان {candidate.confidence}٪
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg font-medium">
                      شکل: {candidate.form}
                    </span>
                    <span className="bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-1 rounded-lg font-mono font-semibold">
                      دوز: {candidate.dosage}
                    </span>
                    {candidate.quantity && (
                      <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg font-mono font-medium">
                        تعداد: {candidate.quantity}
                      </span>
                    )}
                  </div>

                  {candidate.frequency && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700">
                      <strong className="text-slate-900 block mb-0.5 font-bold">دستور مصرف رمزگشایی شده:</strong>
                      {candidate.frequency}
                    </div>
                  )}

                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    {candidate.explanation}
                  </p>

                  {candidate.lasaAlert && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-800 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <span>{candidate.lasaAlert}</span>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => onSelectDrugByName(candidate.genericName || candidate.drugName)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline flex items-center gap-1"
                    >
                      <span>مشاهده در پایگاه داده داروها</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Clinical Notes */}
          {analysisResult.clinicalNotes && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-xs text-slate-700 space-y-1">
              <span className="text-emerald-800 font-bold block">
                نکات داروسازی و مشاوره بالینی:
              </span>
              <p className="leading-relaxed font-medium">{analysisResult.clinicalNotes}</p>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
