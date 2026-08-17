import React, { useState, useMemo, useEffect, useRef } from 'react';
import { DrugItem } from '../types';
import { CATEGORIES, DOSAGE_FORMS, SPECIALTIES } from '../data/formsData';
import { 
  Search, 
  Filter, 
  ShieldAlert, 
  Pill, 
  Eye, 
  Download, 
  Layers,
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';
import { drugsToCSV } from '../utils/csvHelper';
import { createDrugSearchWorker } from '../utils/workerSearch';
import { createDrugSearchWorker } from '../utils/workerSearch';

interface DrugCatalogProps {
  drugs: DrugItem[];
  onSelectDrug: (drug: DrugItem) => void;
  onOpenAddModal: () => void;
}

export const DrugCatalog: React.FC<DrugCatalogProps> = ({
  drugs,
  onSelectDrug,
  onOpenAddModal,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');

  // Build a searchable index once instead of lowercasing every field on every keystroke.
  const searchIndex = useMemo(() => drugs.map((drug) => ({
    drug,
    text: [drug.genericName, drug.persianName, ...drug.brandNames, ...(drug.commonPrescriptionAbbreviations || []), ...drug.dosages]
      .join(' ')
      .toLowerCase()
  })), [drugs]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(searchQuery), 180);
    return () => window.clearTimeout(t);
  }, [searchQuery]);
  const [selectedCategory, setSelectedCategory] = useState<string>('همه دسته‌ها');
  const [selectedForm, setSelectedForm] = useState<string>('all');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('همه تخصص‌ها');
  const [onlyLASA, setOnlyLASA] = useState<boolean>(false);
  const [onlyCustom, setOnlyCustom] = useState<boolean>(false);

  const workerRef = useRef<Worker|null>(null);
  const [workerResults, setWorkerResults] = useState<DrugItem[] | null>(null);

  useEffect(() => {
    workerRef.current = createDrugSearchWorker();
    return () => workerRef.current?.terminate();
  }, []);

  useEffect(() => {
    if (!workerRef.current) return;
    const id = Date.now();
    const handler = (e: MessageEvent) => { if (e.data.id === id) setWorkerResults(e.data.result); };
    workerRef.current.addEventListener('message', handler);
    workerRef.current.postMessage({id, query: debouncedQuery, index: searchIndex});
    return () => workerRef.current?.removeEventListener('message', handler);
  }, [debouncedQuery, searchIndex]);

  const workerRef = useRef<Worker | null>(null);
  const [workerResults, setWorkerResults] = useState<DrugItem[] | null>(null);

  useEffect(() => {
    workerRef.current = createDrugSearchWorker();
    return () => workerRef.current?.terminate();
  }, []);

  useEffect(() => {
    if (!workerRef.current) return;
    const id = Date.now();
    const handler = (e: MessageEvent) => { if (e.data.id === id) setWorkerResults(e.data.result); };
    workerRef.current.addEventListener('message', handler);
    workerRef.current.postMessage({ id, query: debouncedQuery, index: searchIndex });
    return () => workerRef.current?.removeEventListener('message', handler);
  }, [debouncedQuery, searchIndex]);

  const filteredDrugs = useMemo(() => {
    const source = workerResults ?? drugs;
    return source.filter((drug) => {
      if (selectedCategory !== 'همه دسته‌ها' && drug.category !== selectedCategory) return false;
      if (selectedForm !== 'all' && !drug.formKeys.includes(selectedForm)) return false;
      if (selectedSpecialty !== 'همه تخصص‌ها' && !drug.specialties.includes(selectedSpecialty)) return false;
      if (onlyLASA && (!drug.lookAlikes || drug.lookAlikes.length === 0)) return false;
      if (onlyCustom && !drug.isCustom) return false;
      return true;
    });
  }, [workerResults, drugs, selectedCategory, selectedForm, selectedSpecialty, onlyLASA, onlyCustom]);

  const visibleDrugs = useMemo(() => filteredDrugs.slice(0, 200), [filteredDrugs]);

  const exportCurrentListJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredDrugs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `pharmacy_drugs_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportCurrentListCSV = () => {
    const csvContent = drugsToCSV(filteredDrugs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `pharmacy_drugs_excel_${Date.now()}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              پایگاه جامع اطلاعات دارویی
            </h1>
            <span className="bg-emerald-50 text-emerald-700 text-xs px-2.5 py-0.5 rounded-full border border-emerald-200 font-bold font-mono">
              {filteredDrugs.length} از {drugs.length} دارو
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            بانک اطلاعاتی ژنریک‌ها، برندهای ایرانی و خارجی، اشکال دارویی و دوزها با جستجوی چندگانه
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm shadow-emerald-600/20"
          >
            <Pill className="w-3.5 h-3.5" />
            <span>+ افزودن داروی جدید</span>
          </button>
          <button
            onClick={exportCurrentListCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 transition-colors shadow-2xs"
            title="دانلود خروجی این لیست با فرمت اکسل CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>خروجی اکسل (CSV)</span>
          </button>
          <button
            onClick={exportCurrentListJSON}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition-colors shadow-2xs"
            title="دانلود خروجی این لیست با فرمت ساختاریافته JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی JSON</span>
          </button>
        </div>
      </div>

      {/* Filter Control Center */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-4">
        
        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی نام ژنریک، نام فارسی، برند (مثلاً Farmentin, Novofen, Gelofen)، دوز یا اختصار..."
            className="w-full bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-11 py-3 text-slate-900 text-sm outline-none placeholder:text-slate-400 transition-all shadow-xs"
            id="catalog-search-input"
          />
          <Search className="w-5 h-5 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded font-medium transition-colors"
            >
              پاک کردن
            </button>
          )}
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          
          {/* Category */}
          <div>
            <label className="text-slate-700 block mb-1 font-semibold">دسته‌بندی دارویی:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
            >
              {CATEGORIES.map((cat, idx) => (
                <option key={idx} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Form */}
          <div>
            <label className="text-slate-700 block mb-1 font-semibold">شکل دارویی:</label>
            <select
              value={selectedForm}
              onChange={(e) => setSelectedForm(e.target.value)}
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
            >
              {DOSAGE_FORMS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.labelPersian} ({f.labelEnglish})
                </option>
              ))}
            </select>
          </div>

          {/* Specialty */}
          <div>
            <label className="text-slate-700 block mb-1 font-semibold">تخصص پزشک:</label>
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
            >
              {SPECIALTIES.map((spec, idx) => (
                <option key={idx} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Toggle Ticks */}
        <div className="flex items-center gap-6 pt-3 border-t border-slate-200 text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900 select-none font-medium">
            <input
              type="checkbox"
              checked={onlyLASA}
              onChange={(e) => setOnlyLASA(e.target.checked)}
              className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
            />
            <span className="flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>فقط داروهای دارای هشدار تشابه اسمی (LASA)</span>
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900 select-none font-medium">
            <input
              type="checkbox"
              checked={onlyCustom}
              onChange={(e) => setOnlyCustom(e.target.checked)}
              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
            />
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>فقط داروهای اختصاصی افزوده‌شده</span>
            </span>
          </label>
        </div>

      </div>

      {/* Drugs Grid View */}
      {filteredDrugs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 shadow-sm">
          <Filter className="w-10 h-10 mx-auto text-slate-400 mb-2" />
          <p className="font-bold text-slate-700">هیچ دارویی با این فیلترها مطابقت ندارد.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrugs.length > 200 && (
            <div className="text-xs text-slate-500 py-2">برای حفظ سرعت، ۲۰۰ نتیجه اول نمایش داده می‌شود. برای نتایج دقیق‌تر عبارت جستجو را کامل‌تر کنید.</div>
          )}
          {visibleDrugs.map((drug) => (
            <div
              key={drug.id}
              onClick={() => onSelectDrug(drug)}
              className="bg-white border border-slate-200 hover:border-emerald-500/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {drug.genericName}
                    </h3>
                    <p className="text-sm font-semibold text-emerald-700">
                      {drug.persianName}
                    </p>
                  </div>
                  {drug.lookAlikes && drug.lookAlikes.length > 0 && (
                    <span className="bg-amber-50 text-amber-800 border border-amber-200 p-1.5 rounded-lg flex-shrink-0" title="دارای هشدار تشابه اسمی">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-500 mb-3">
                  <span className="bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded text-[11px] border border-slate-200">
                    {drug.category}
                  </span>
                </div>

                {/* Brands */}
                {drug.brandNames && drug.brandNames.length > 0 && (
                  <div className="mb-3">
                    <span className="text-[11px] text-slate-500 block mb-1 font-medium">برندهای تجاری:</span>
                    <div className="flex flex-wrap gap-1">
                      {drug.brandNames.slice(0, 3).map((brand, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[11px] font-medium"
                        >
                          {brand}
                        </span>
                      ))}
                      {drug.brandNames.length > 3 && (
                        <span className="text-[10px] text-slate-400 self-center">
                          +{drug.brandNames.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Forms & Dosages */}
                <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[11px] text-slate-500 font-medium">اشکال:</span>
                    {drug.forms.map((f, idx) => (
                      <span
                        key={idx}
                        className="bg-teal-50 text-teal-800 border border-teal-200 px-1.5 py-0.5 rounded text-[10px] font-medium"
                      >
                        {f.split(' ')[0]}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[11px] text-slate-500 font-medium">دوزها:</span>
                    {drug.dosages.map((d, idx) => (
                      <span
                        key={idx}
                        className="bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-emerald-700 font-bold">
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  <span>مشاهده پرونده کامل</span>
                </span>
                <span className="text-slate-400 text-[11px]">کلیک کنید</span>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
