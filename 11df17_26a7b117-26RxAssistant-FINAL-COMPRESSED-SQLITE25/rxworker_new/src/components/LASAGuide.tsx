import React, { useState } from 'react';
import { DrugItem } from '../types';
import { ShieldAlert, AlertTriangle, Search, CheckCircle2, ArrowRightLeft } from 'lucide-react';

interface LASAGuideProps {
  drugs: DrugItem[];
  onSelectDrug: (drug: DrugItem) => void;
}

interface LASAPair {
  drug1: string;
  drug2: string;
  category: string;
  riskLevel: 'بحرانی (Critical)' | 'بالا (High)' | 'متوسط (Medium)';
  confusionCause: string;
  distinctionTip: string;
}

const HIGH_RISK_LASA_PAIRS: LASAPair[] = [
  {
    drug1: 'Amlodipine (نورواسک)',
    drug2: 'Amitriptyline (امی‌تریپتیلین)',
    category: 'قلب / اعصاب',
    riskLevel: 'بحرانی (Critical)',
    confusionCause: 'شروع با Am... و تلفظ بسیار مشابه در نسخه',
    distinctionTip: 'آملودیپین داروی فشار خون (دوزهای ۲.۵، ۵، ۱۰mg) است؛ آمی‌تریپتیلین داروی ضدافسردگی سه‌حلقه‌ای (دوزهای ۱۰، ۲۵، ۵۰mg) است.',
  },
  {
    drug1: 'Ceftriaxone (سفتریاکسون)',
    drug2: 'Cefotaxime (سفوتاکسیم)',
    category: 'آنتی‌بیوتیک تزریقی',
    riskLevel: 'بحرانی (Critical)',
    confusionCause: 'هر دو سفالوسپورین نسل سوم با پیشوند Cef... و پسوند ...xime/...xone',
    distinctionTip: 'سفتریاکسون معمولاً هر ۱۲ تا ۲۴ ساعت و سفوتاکسیم هر ۶ تا ۸ ساعت تجویز می‌شود. سفتریاکسون با سرم‌های کلسیم‌دار ناسازگاری کشنده دارد.',
  },
  {
    drug1: 'Metformin (متفورمین)',
    drug2: 'Metronidazole (مترونیدازول)',
    category: 'دیابت / ضدعفونت',
    riskLevel: 'بالا (High)',
    confusionCause: 'شروع با Met... و اختصار متداول Met 500 یا Metro 500',
    distinctionTip: 'متفورمین قند خون را کاهش می‌دهد (دوزهای ۵۰۰، ۱۰۰۰)؛ مترونیدازول آنتی‌بیوتیک ضد باکتری/انگل (دوزهای ۲۵۰، ۵۰۰) است.',
  },
  {
    drug1: 'Novofen (نوافن)',
    drug2: 'Gelofen (ژلوفن) / Baclofen (باکلوفن)',
    category: 'مسکن / شل‌کننده عضلانی',
    riskLevel: 'بالا (High)',
    confusionCause: 'پسوند مشترک ...fen و ظاهر مشابه کپسول‌های ژلاتینی',
    distinctionTip: 'نوافن مسکن ترکیبی (استامینوفن+کافئین+ایبوپروفن) است؛ ژلوفن ایبوپروفن ژله‌ای ۴۰۰؛ باکلوفن شل‌کننده عضلات اسکلتی در دوزهای ۱۰ و ۲۵.',
  },
  {
    drug1: 'Celecoxib (سلکوکسیب)',
    drug2: 'Celexa / Citalopram (سیتالوپرام)',
    category: 'مسکن / روانپزشکی',
    riskLevel: 'بالا (High)',
    confusionCause: 'شروع با Cel... در نگارش خطی پزشکان',
    distinctionTip: 'سلکوکسیب ضدالتهاب غیراستروئیدی COX-2 در دوزهای ۱۰۰ و ۲۰۰ میلی‌گرم است؛ سیتالوپرام داروی ضد افسردگی SSRI در دوزهای ۲۰ و ۴۰.',
  },
  {
    drug1: 'Tamsulosin (تامسولوسین)',
    drug2: 'Tizanidine (تیزانیدین) / Tolterodine',
    category: 'اورولوژی / عضلانی',
    riskLevel: 'متوسط (Medium)',
    confusionCause: 'شروع با T... و پسوند ...in یا دوزهای میلی‌گرمی نزدیک',
    distinctionTip: 'تامسولوسین کپسول ۰.۴ برای پروستات و دفع سنگ؛ تیزانیدین قرص ۲ و ۴ میلی‌گرم شل‌کننده عضلانی با ایجاد خواب‌آلودگی.',
  },
  {
    drug1: 'Prednisolone (پردنیزولون)',
    drug2: 'Prednisone (پردنیزون)',
    category: 'کورتیکواستروئید',
    riskLevel: 'متوسط (Medium)',
    confusionCause: 'نام و فرمولاسیون بسیار نزدیک',
    distinctionTip: 'پردنیزولون فرم فعال کبدی است و در بیماران نارسایی کبدی ترجیح داده می‌شود.',
  },
  {
    drug1: 'Clopidogrel (پلاویکس)',
    drug2: 'Clonazepam (کلونازپام)',
    category: 'قلب / اعصاب',
    riskLevel: 'بحرانی (Critical)',
    confusionCause: 'شروع با Clo... در دست‌خط‌های سریع',
    distinctionTip: 'کلوپیدوگرل ضد پلاکت قلبی (دوز ۷۵mg)؛ کلونازپام بنزودیازپین خواب‌آور و آرام‌بخش (دوز ۱ و ۲mg).',
  },
];

export const LASAGuide: React.FC<LASAGuideProps> = ({ drugs, onSelectDrug }) => {
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredPairs = HIGH_RISK_LASA_PAIRS.filter((pair) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      pair.drug1.toLowerCase().includes(q) ||
      pair.drug2.toLowerCase().includes(q) ||
      pair.category.toLowerCase().includes(q) ||
      pair.distinctionTip.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-50 via-slate-50 to-rose-50 border border-amber-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-12 h-12 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-amber-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              مرکز ایمنی و هشدارهای تشابه اسمی داروها (LASA)
            </h1>
            <p className="text-sm text-slate-600 font-medium">
              راهنمای پیشگیری از خطاهای نسخه‌پیچی داروهای با نام، تلفظ یا ظاهر مشابه در داروخانه‌های ایران
            </p>
          </div>
        </div>
      </div>

      {/* Search Filter */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-center gap-3 shadow-sm">
        <Search className="w-5 h-5 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="جستجوی داروی مشابه (مثلاً Amlodipine، Ceftriaxone، Novofen...)"
          className="w-full bg-transparent text-slate-900 text-sm outline-none placeholder:text-slate-400 font-medium"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg font-medium transition-colors"
          >
            پاک کردن
          </button>
        )}
      </div>

      {/* Pairs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredPairs.map((pair, idx) => {
          const isCritical = pair.riskLevel.includes('بحرانی');
          const isHigh = pair.riskLevel.includes('بالا');

          return (
            <div
              key={idx}
              className="bg-white border border-slate-200 hover:border-amber-400 rounded-2xl p-6 shadow-sm hover:shadow-md space-y-4 transition-all"
            >
              {/* Header Badges */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                  {pair.category}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                    isCritical
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : isHigh
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-yellow-50 text-yellow-800 border-yellow-200'
                  }`}
                >
                  خطر: {pair.riskLevel}
                </span>
              </div>

              {/* Drugs VS box */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 text-center">
                <div className="flex-1">
                  <span className="text-sm font-bold text-emerald-700 block">
                    {pair.drug1}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 flex-shrink-0 shadow-2xs">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <span className="text-sm font-bold text-sky-800 block">
                    {pair.drug2}
                  </span>
                </div>
              </div>

              {/* Cause */}
              <div className="text-xs text-slate-700 space-y-1">
                <strong className="text-amber-800 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  علت تشابه و اشتباه:
                </strong>
                <p className="leading-relaxed text-slate-600 font-normal">{pair.confusionCause}</p>
              </div>

              {/* Tip */}
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 text-xs text-slate-800 space-y-1">
                <strong className="text-emerald-800 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  نکته تمایز و پیشگیری:
                </strong>
                <p className="leading-relaxed font-medium">{pair.distinctionTip}</p>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
