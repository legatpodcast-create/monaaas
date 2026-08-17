import React from 'react';
import { DrugItem } from '../types';
import { 
  X, 
  Pill, 
  ShieldAlert, 
  CheckCircle2, 
  Info, 
  Thermometer, 
  FileText, 
  Layers, 
  Building,
  HeartPulse
} from 'lucide-react';

interface DrugDetailModalProps {
  drug: DrugItem | null;
  onClose: () => void;
  onSelectRelatedDrug?: (drugName: string) => void;
}

export const DrugDetailModal: React.FC<DrugDetailModalProps> = ({
  drug,
  onClose,
  onSelectRelatedDrug,
}) => {
  if (!drug) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      id="drug-detail-backdrop"
    >
      <div 
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl text-slate-900 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="drug-detail-modal-card"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          id="close-modal-btn"
          aria-label="بستن"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-4 mb-6 pr-2">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0 shadow-2xs">
            <Pill className="w-7 h-7 text-emerald-700" />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-bold text-slate-900 tracking-wide">
                {drug.genericName}
              </h2>
              {drug.isCustom && (
                <span className="bg-emerald-50 text-emerald-700 text-xs px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold">
                  داروی اختصاصی
                </span>
              )}
              {drug.pregnancyCategory && (
                <span className="bg-purple-50 text-purple-700 text-xs px-2.5 py-0.5 rounded-full border border-purple-200 font-semibold">
                  رده بارداری: {drug.pregnancyCategory}
                </span>
              )}
            </div>
            <p className="text-lg text-emerald-700 font-semibold mt-1">
              {drug.persianName}
            </p>
            <span className="inline-block text-xs text-slate-700 mt-1 bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg font-medium">
              دسته: {drug.category}
            </span>
          </div>
        </div>

        {/* Content sections */}
        <div className="space-y-5">
          
          {/* Brand names */}
          {drug.brandNames && drug.brandNames.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2.5">
                <Building className="w-4 h-4 text-emerald-700" />
                <span>برندهای رایج در بازار دارویی ایران و جهان:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {drug.brandNames.map((brand, idx) => (
                  <span
                    key={idx}
                    className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-lg text-sm font-medium"
                  >
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Forms & Dosages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Forms */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2.5">
                <Layers className="w-4 h-4 text-teal-700" />
                <span>اشکال دارویی موجود:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {drug.forms.map((form, idx) => (
                  <span
                    key={idx}
                    className="bg-teal-50 border border-teal-200 text-teal-800 px-2.5 py-1 rounded-md text-xs font-medium"
                  >
                    {form}
                  </span>
                ))}
              </div>
            </div>

            {/* Dosages */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-700" />
                <span>دوزها و مقادیر موجود:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {drug.dosages.map((dose, idx) => (
                  <span
                    key={idx}
                    className="bg-sky-50 border border-sky-200 text-sky-800 px-2.5 py-1 rounded-md text-xs font-mono font-semibold"
                  >
                    {dose}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Common Prescription Abbreviations */}
          {drug.commonPrescriptionAbbreviations && drug.commonPrescriptionAbbreviations.length > 0 && (
            <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900 mb-2.5">
                <FileText className="w-4 h-4 text-indigo-700" />
                <span>نمونه‌های نگارش و اختصارات رایج در نسخه‌های پزشکان:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {drug.commonPrescriptionAbbreviations.map((abbr, idx) => (
                  <span
                    key={idx}
                    className="bg-white border border-indigo-200 text-indigo-800 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold tracking-wide shadow-2xs"
                  >
                    {abbr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Look-Alikes (LASA Alert) */}
          {drug.lookAlikes && drug.lookAlikes.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 mb-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>هشدار خطای نسخه‌خوانی و تشابه اسمی (LASA):</span>
              </div>
              <p className="text-xs text-slate-600 mb-2.5">
                این دارو ممکن است در خطوط ناخوانا با داروهای زیر اشتباه گرفته شود:
              </p>
              <div className="flex flex-wrap gap-2">
                {drug.lookAlikes.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (onSelectRelatedDrug) {
                        onSelectRelatedDrug(item);
                      }
                    }}
                    className="bg-amber-100/80 hover:bg-amber-200 text-amber-900 border border-amber-300 px-3 py-1 rounded-lg text-xs font-bold transition-colors shadow-2xs"
                  >
                    ⚠️ {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Instructions & Pharmacy Notes */}
          {drug.instructions && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-1.5">
                <Info className="w-4 h-4 text-emerald-700" />
                <span>نکات نسخه‌پیچی و مشاوره دارویی به بیمار:</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed font-normal">
                {drug.instructions}
              </p>
            </div>
          )}

          {/* Storage & Specialties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {drug.storageConditions && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
                <Thermometer className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-semibold text-slate-600 block">شرایط نگهداری:</span>
                  <span className="text-xs text-slate-800 font-medium">{drug.storageConditions}</span>
                </div>
              </div>
            )}

            {drug.specialties && drug.specialties.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
                <HeartPulse className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-semibold text-slate-600 block">تخصص‌های مرتبط:</span>
                  <span className="text-xs text-slate-800 font-medium">{drug.specialties.join('، ')}</span>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl border border-slate-200 transition-colors shadow-2xs"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
