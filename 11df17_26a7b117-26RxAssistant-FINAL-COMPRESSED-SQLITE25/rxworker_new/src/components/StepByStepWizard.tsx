import React, { useState, useMemo } from 'react';
import { DrugItem, FilterCriteria, LetterMatchMode, SearchResultItem } from '../types';
import { DOSAGE_FORMS, SPECIALTIES } from '../data/formsData';
import { searchDrugs } from '../utils/searchEngine';
import { 
  Pill, 
  Search, 
  RotateCcw, 
  Sparkles, 
  ShieldAlert, 
  ChevronRight, 
  ChevronLeft, 
  Eye, 
  HelpCircle,
  Hash,
  Stethoscope,
  Lightbulb,
  CheckCircle2
} from 'lucide-react';

interface StepByStepWizardProps {
  drugs: DrugItem[];
  onSelectDrug: (drug: DrugItem) => void;
  onOpenAIWithContext: (letters: string, form: string, dosage: string) => void;
}

const COMMON_DOSAGE_CHIPS = [
  '500',
  '250',
  '625',
  '400',
  '200',
  '100',
  '50',
  '40',
  '25',
  '20',
  '10',
  '5',
  '1g',
  '50000',
  '0.5',
  '0.3%',
];

const PRESET_EXAMPLES = [
  { label: 'مثال ۱: Amox... دوز 500', letters: 'Amox', form: 'cap', dosage: '500' },
  { label: 'مثال ۲: Farmentin یا Co-Amox', letters: 'Farm', form: 'tab', dosage: '625' },
  { label: 'مثال ۳: قرص شروع با L دوز 50', letters: 'Los', form: 'tab', dosage: '50' },
  { label: 'مثال ۴: کپسول شروع با O دوز 20', letters: 'Ome', form: 'cap', dosage: '20' },
  { label: 'مثال ۵: شربت با الگوی Diphen', letters: 'Diph', form: 'syr', dosage: '' },
  { label: 'مثال ۶: پماد با الگوی ...betasol', letters: 'betasol', form: 'oint_cream', dosage: '' },
];

export const StepByStepWizard: React.FC<StepByStepWizardProps> = ({
  drugs,
  onSelectDrug,
  onOpenAIWithContext,
}) => {
  // Wizard state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [form, setForm] = useState<string>('all');
  const [lettersQuery, setLettersQuery] = useState<string>('');
  const [letterMode, setLetterMode] = useState<LetterMatchMode>('starts_with');
  const [dosageQuery, setDosageQuery] = useState<string>('');
  const [specialty, setSpecialty] = useState<string>('همه تخصص‌ها');
  const [category] = useState<string>('همه دسته‌ها');
  const [onlyLASA, setOnlyLASA] = useState<boolean>(false);

  // Search execution
  const searchCriteria: FilterCriteria = useMemo(() => ({
    form,
    lettersQuery,
    letterMode,
    dosageQuery,
    specialty,
    category,
    onlyLASA,
  }), [form, lettersQuery, letterMode, dosageQuery, specialty, category, onlyLASA]);

  const searchResults: SearchResultItem[] = useMemo(() => {
    return searchDrugs(drugs, searchCriteria);
  }, [drugs, searchCriteria]);

  const visibleResults = useMemo(() => searchResults.slice(0, 100), [searchResults]);

  const handleReset = () => {
    setForm('all');
    setLettersQuery('');
    setLetterMode('starts_with');
    setDosageQuery('');
    setSpecialty('همه تخصص‌ها');
    setOnlyLASA(false);
    setCurrentStep(1);
  };

  const applyPreset = (preset: typeof PRESET_EXAMPLES[0]) => {
    setLettersQuery(preset.letters);
    setForm(preset.form);
    setDosageQuery(preset.dosage);
  };

  const insertWildcard = (char: string) => {
    setLettersQuery((prev) => prev + char);
    if (letterMode !== 'pattern') {
      setLetterMode('pattern');
    }
  };

  // Highlight matched substring
  const renderHighlighted = (text: string, query: string) => {
    if (!query || query.length < 2) return text;
    const cleanQ = query.toLowerCase().replace(/[*_?]/g, '');
    if (!cleanQ) return text;

    const lower = text.toLowerCase();
    const idx = lower.indexOf(cleanQ);
    if (idx === -1) return text;

    const before = text.substring(0, idx);
    const match = text.substring(idx, idx + cleanQ.length);
    const after = text.substring(idx + cleanQ.length);

    return (
      <>
        {before}
        <span className="bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-bold border-b-2 border-amber-400">
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <div className="space-y-8">
      
      {/* Top Banner / Helper Box */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-900 border border-emerald-800/60 rounded-2xl p-5 sm:p-6 shadow-md text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0 shadow-inner">
              <Sparkles className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white">
                دستیار هوشمند پیشنهاد داروی نسخه
              </h1>
              <p className="text-sm text-slate-200 mt-0.5">
                با پاسخ به سوالات ساده، داروی مورد نظر نسخه را در چند ثانیه پیدا کنید.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-colors border border-white/15 shadow-sm"
              id="reset-wizard-btn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>پاکسازی همه فیلترها</span>
            </button>
            <button
              onClick={() => onOpenAIWithContext(lettersQuery, form, dosageQuery)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-900/30"
              id="ai-helper-btn"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>تحلیل با هوش مصنوعی</span>
            </button>
          </div>
        </div>

        {/* Quick presets for testing */}
        <div className="mt-4 pt-3 border-t border-white/15 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-slate-300 flex items-center gap-1 flex-shrink-0 font-medium">
            <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
            تست سریع نمونه‌ها:
          </span>
          {PRESET_EXAMPLES.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => applyPreset(preset)}
              className="bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg border border-white/15 whitespace-nowrap transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Step Navigator Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        
        {/* Stepper Tabs Header */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold">
          
          <button
            onClick={() => setCurrentStep(1)}
            className={`p-3.5 sm:p-4 text-center flex items-center justify-center gap-2 transition-all ${
              currentStep === 1
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-600 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
            id="step-tab-1"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              ۱
            </span>
            <span>شکل دارویی</span>
            {form !== 'all' && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setCurrentStep(2)}
            className={`p-3.5 sm:p-4 text-center flex items-center justify-center gap-2 transition-all ${
              currentStep === 2
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-600 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
            id="step-tab-2"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              ۲
            </span>
            <span>حروف خوانده‌شده</span>
            {lettersQuery && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setCurrentStep(3)}
            className={`p-3.5 sm:p-4 text-center flex items-center justify-center gap-2 transition-all ${
              currentStep === 3
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-600 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
            id="step-tab-3"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              ۳
            </span>
            <span>دوز / قدرت دارو</span>
            {dosageQuery && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setCurrentStep(4)}
            className={`p-3.5 sm:p-4 text-center flex items-center justify-center gap-2 transition-all ${
              currentStep === 4
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-600 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
            id="step-tab-4"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              ۴
            </span>
            <span>تخصص پزشک</span>
            {specialty !== 'همه تخصص‌ها' && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            )}
          </button>
        </div>

        {/* Step Body */}
        <div className="p-5 sm:p-8">
          
          {/* STEP 1: Dosage Form */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Pill className="w-5 h-5 text-emerald-600" />
                    <span>سوال ۱: شکل دارویی تجویز شده چیست؟</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    (اختیاری: اگر در نسخه کلماتی مانند Tab, Cap, Syr, Amp و ... دیدید انتخاب کنید، در غیر اینصورت می‌توانید رد شوید)
                  </p>
                </div>
                {form !== 'all' && (
                  <button
                    onClick={() => setForm('all')}
                    className="text-xs text-slate-500 hover:text-emerald-700 underline font-medium"
                  >
                    حذف فیلتر شکل
                  </button>
                )}
              </div>

              {/* Form Option Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {DOSAGE_FORMS.map((f) => {
                  const isSelected = form === f.key;
                  return (
                    <button
                      key={f.key}
                      onClick={() => setForm(f.key)}
                      className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm font-bold ring-1 ring-emerald-500'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-sm">{f.labelPersian}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <span className={`text-[11px] font-mono ${isSelected ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {f.labelEnglish}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <span className="text-xs text-slate-600">
                  انتخاب فعلی: <strong className="text-emerald-700 font-bold">{DOSAGE_FORMS.find((df) => df.key === form)?.labelPersian || 'همه اشکال'}</strong>
                </span>
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <span>مرحله بعد: حروف خوانده‌شده</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Letters Read */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-fadeIn">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Search className="w-5 h-5 text-emerald-600" />
                  <span>سوال ۲: چه حروفی را از نسخه توانستید بخوانید؟</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  می‌توانید حروف ابتدایی، انتهایی یا حروفی با جای خالی (مثلا Amox یا C...in یا A*x*) را به انگلیسی یا فارسی وارد کنید.
                </p>
              </div>

              {/* Big Letters Input Box */}
              <div className="relative">
                <input
                  type="text"
                  value={lettersQuery}
                  onChange={(e) => setLettersQuery(e.target.value)}
                  placeholder="مثلاً: Amox یا Gel یا Co-amox یا *prazol* یا C...cin"
                  className="w-full bg-white border-2 border-emerald-500/50 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/10 rounded-2xl px-5 py-4 text-slate-900 text-lg sm:text-xl font-mono tracking-wider outline-none placeholder:text-slate-400 transition-all text-left shadow-xs"
                  dir="ltr"
                  autoFocus
                  id="wizard-letters-input"
                />
                {lettersQuery && (
                  <button
                    onClick={() => setLettersQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
                  >
                    پاک کردن
                  </button>
                )}
              </div>

              {/* Match Mode Switcher */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  نحوه تطابق حروف در نسخه:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  
                  <button
                    onClick={() => setLetterMode('starts_with')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                      letterMode === 'starts_with'
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    شروع با این حروف (مثلا Amox...)
                  </button>

                  <button
                    onClick={() => setLetterMode('anywhere')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                      letterMode === 'anywhere'
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    هر جای کلمه (شامل این حروف)
                  </button>

                  <button
                    onClick={() => setLetterMode('ends_with')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                      letterMode === 'ends_with'
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    پایان با این حروف (مثلا ...cillin)
                  </button>

                  <button
                    onClick={() => setLetterMode('pattern')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                      letterMode === 'pattern'
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    الگو با جای خالی (* یا _)
                  </button>

                  <button
                    onClick={() => setLetterMode('fuzzy')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                      letterMode === 'fuzzy'
                        ? 'bg-amber-600 text-white border-amber-600 font-bold shadow-sm shadow-amber-600/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                    title="تحمل خطاهای دست‌خط (مانند تشابه m با rn، یا c با e)"
                  >
                    🔍 فازی (خطای دست‌خط)
                  </button>

                </div>
              </div>

              {/* Wildcard helper buttons */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 flex-wrap text-xs">
                <span className="text-slate-600 flex items-center gap-1.5 font-medium">
                  <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                  درج علامت برای حروف ناخوانای وسط کلمه:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => insertWildcard('*')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-emerald-700 rounded-lg font-mono border border-slate-300 font-bold shadow-xs transition-colors"
                  >
                    + درج * (چند حرف ناخوانا)
                  </button>
                  <button
                    onClick={() => insertWildcard('_')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-teal-700 rounded-lg font-mono border border-slate-300 font-bold shadow-xs transition-colors"
                  >
                    + درج _ (یک حرف ناخوانا)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>مرحله قبل</span>
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <span>مرحله بعد: دوز دارو</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Dosage / Strength */}
          {currentStep === 3 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Hash className="w-5 h-5 text-emerald-600" />
                    <span>سوال ۳: دوز یا عدد نوشته‌شده روی نسخه چقدر است؟</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    (اختیاری: مثل 500, 250, 625, 40, 20, 10, 1g و غیره)
                  </p>
                </div>
                {dosageQuery && (
                  <button
                    onClick={() => setDosageQuery('')}
                    className="text-xs text-slate-500 hover:text-emerald-700 underline font-medium"
                  >
                    حذف دوز
                  </button>
                )}
              </div>

              {/* Dosage Input */}
              <div className="max-w-md">
                <input
                  type="text"
                  value={dosageQuery}
                  onChange={(e) => setDosageQuery(e.target.value)}
                  placeholder="مثلا 500 یا 625 یا 20mg یا 1g"
                  className="w-full bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-4 py-3 text-slate-900 text-lg font-mono outline-none text-left shadow-xs"
                  dir="ltr"
                  id="wizard-dosage-input"
                />
              </div>

              {/* Quick Dosage Chips */}
              <div className="space-y-2">
                <span className="text-xs text-slate-600 block font-semibold">
                  انتخاب سریع دوزهای پرکاربرد:
                </span>
                <div className="flex flex-wrap gap-2">
                  {COMMON_DOSAGE_CHIPS.map((chip) => {
                    const isSelected = dosageQuery === chip;
                    return (
                      <button
                        key={chip}
                        onClick={() => setDosageQuery(chip)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all border ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm ring-1 ring-emerald-500'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>مرحله قبل</span>
                </button>
                <button
                  onClick={() => setCurrentStep(4)}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <span>مرحله بعد: تخصص پزشک</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Specialty & Clinical Context */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-emerald-600" />
                    <span>سوال ۴: تخصص پزشک یا زمینه نسخه چیست؟</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    (اختیاری: برای محدود کردن جستجو بر اساس زمینه بالینی نسخه)
                  </p>
                </div>
                {specialty !== 'همه تخصص‌ها' && (
                  <button
                    onClick={() => setSpecialty('همه تخصص‌ها')}
                    className="text-xs text-slate-500 hover:text-emerald-700 underline font-medium"
                  >
                    همه تخصص‌ها
                  </button>
                )}
              </div>

              {/* Specialty Chips */}
              <div className="flex flex-wrap gap-2">
                {SPECIALTIES.map((spec) => {
                  const isSelected = specialty === spec;
                  return (
                    <button
                      key={spec}
                      onClick={() => setSpecialty(spec)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-sm ring-1 ring-emerald-500'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {spec}
                    </button>
                  );
                })}
              </div>

              {/* LASA toggle */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span className="text-xs text-amber-900 font-semibold">
                    فقط داروهای دارای هشدار تشابه اسمی و خطر خطای نسخه‌خوانی (LASA) را نشان بده
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={onlyLASA}
                  onChange={(e) => setOnlyLASA(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  id="wizard-only-lasa-toggle"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>مرحله قبل</span>
                </button>
                <button
                  onClick={() => {
                    const el = document.getElementById('search-results-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <span>مشاهده داروها در لیست زیر</span>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Real-time Suggested Results Matrix */}
      <div id="search-results-section" className="space-y-4">
        
        {/* Results Header */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span>داروهای پیشنهادی سیستم</span>
              <span className="bg-emerald-50 text-emerald-700 text-xs px-2.5 py-0.5 rounded-full border border-emerald-200 font-mono font-bold">
                {searchResults.length} دارو
              </span>
            </h2>
          </div>

          {/* Active filters indicators */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-600">
            {form !== 'all' && (
              <span className="bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md shadow-2xs">
                شکل: {DOSAGE_FORMS.find((f) => f.key === form)?.labelPersian}
              </span>
            )}
            {lettersQuery && (
              <span className="bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-mono shadow-2xs">
                حروف: "{lettersQuery}"
              </span>
            )}
            {dosageQuery && (
              <span className="bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-mono shadow-2xs">
                دوز: {dosageQuery}
              </span>
            )}
            {specialty !== 'همه تخصص‌ها' && (
              <span className="bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md shadow-2xs">
                تخصص: {specialty}
              </span>
            )}
          </div>
        </div>

        {/* Results Cards List */}
        {searchResults.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">
              هیچ دارویی با این مشخصات یافت نشد
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              شاید حروف یا دوز کمی متفاوت نوشته شده باشد. حالت جستجو را به «فازی» تغییر دهید یا برخی فیلترها را حذف کنید.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setLetterMode('fuzzy')}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shadow-xs"
              >
                فعال‌سازی جستجوی فازی (خطای دست‌خط)
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200"
              >
                پاکسازی فیلترها
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleResults.map(({ drug, score, matchReasons, matchedBrandName }) => (
              <div
                key={drug.id}
                onClick={() => onSelectDrug(drug)}
                className="bg-white border border-slate-200 hover:border-emerald-500/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                id={`drug-card-${drug.id}`}
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] px-2.5 py-0.5 rounded-full font-semibold">
                      تطابق {Math.min(100, score)}٪
                    </span>
                    {drug.lookAlikes && drug.lookAlikes.length > 0 && (
                      <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[11px] px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                        <ShieldAlert className="w-3 h-3 text-amber-600" />
                        <span>هشدار LASA</span>
                      </span>
                    )}
                  </div>

                  {/* Drug Names */}
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors tracking-wide font-sans">
                    {renderHighlighted(drug.genericName, lettersQuery)}
                  </h3>
                  <p className="text-sm font-semibold text-emerald-700 mt-0.5">
                    {renderHighlighted(drug.persianName, lettersQuery)}
                  </p>

                  {/* Matched Brand Highlight or Brand List */}
                  {drug.brandNames && drug.brandNames.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      <span className="text-[11px] text-slate-500 ml-1 font-medium">برندها:</span>
                      {drug.brandNames.slice(0, 3).map((brand, idx) => {
                        const isThisMatched = matchedBrandName === brand;
                        return (
                          <span
                            key={idx}
                            className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                              isThisMatched
                                ? 'bg-amber-50 text-amber-900 border border-amber-300 font-bold'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {renderHighlighted(brand, lettersQuery)}
                          </span>
                        );
                      })}
                      {drug.brandNames.length > 3 && (
                        <span className="text-[10px] text-slate-400 self-center">
                          +{drug.brandNames.length - 3} بیشتر
                        </span>
                      )}
                    </div>
                  )}

                  {/* Forms & Dosages */}
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-slate-500 font-medium">اشکال:</span>
                      {drug.forms.slice(0, 2).map((fm, idx) => (
                        <span
                          key={idx}
                          className="bg-teal-50 text-teal-800 border border-teal-200 text-[10px] px-2 py-0.5 rounded font-medium"
                        >
                          {fm.split(' ')[0]}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-slate-500 font-medium">دوزها:</span>
                      {drug.dosages.slice(0, 4).map((ds, idx) => {
                        const isDoseMatched = dosageQuery && ds.includes(dosageQuery);
                        return (
                          <span
                            key={idx}
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                              isDoseMatched
                                ? 'bg-sky-600 text-white border border-sky-600'
                                : 'bg-sky-50 text-sky-800 border border-sky-200'
                            }`}
                          >
                            {ds}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Match Reason badging */}
                  {matchReasons.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {matchReasons.slice(0, 2).map((reason, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-50 text-slate-600 text-[10px] px-2 py-0.5 rounded border border-slate-200"
                        >
                          ✓ {reason}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Action */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span>مشاهده اطلاعات و نکات نسخه</span>
                  </span>
                  <ChevronLeft className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

    </div>
  );
};
