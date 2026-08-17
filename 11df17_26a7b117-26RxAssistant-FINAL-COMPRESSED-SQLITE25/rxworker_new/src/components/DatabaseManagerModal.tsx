import React, { useState, useRef } from 'react';
import { DrugItem } from '../types';
import { CATEGORIES, DOSAGE_FORMS, SPECIALTIES } from '../data/formsData';
import { 
  X, 
  Database, 
  Upload, 
  Download, 
  PlusCircle, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle,
  FileSpreadsheet,
  FileCode,
  FileText,
  Table
} from 'lucide-react';
import { csvToDrugs, drugsToCSV, getSampleCSVTemplate } from '../utils/csvHelper';

interface DatabaseManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  drugs: DrugItem[];
  onAddDrug: (newDrug: DrugItem) => void;
  onImportDrugs: (importedList: DrugItem[]) => void;
  onResetDatabase: () => void;
}

export const DatabaseManagerModal: React.FC<DatabaseManagerModalProps> = ({
  isOpen,
  onClose,
  drugs,
  onAddDrug,
  onImportDrugs,
  onResetDatabase,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'add' | 'import' | 'backup'>('add');

  // New Drug Form State
  const [genericName, setGenericName] = useState<string>('');
  const [persianName, setPersianName] = useState<string>('');
  const [brandNamesText, setBrandNamesText] = useState<string>('');
  const [selectedForms, setSelectedForms] = useState<string[]>(['tab']);
  const [dosagesText, setDosagesText] = useState<string>('');
  const [category, setCategory] = useState<string>(CATEGORIES[1] || 'آنتی بیوتیک و ضد عفونت');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>(['عمومی و اورژانس']);
  const [lookAlikesText, setLookAlikesText] = useState<string>('');
  const [abbreviationsText, setAbbreviationsText] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [storageConditions, setStorageConditions] = useState<string>('دمای اتاق زیر ۲۵ درجه');

  // Import state
  const [importText, setImportText] = useState<string>('');
  const [importType, setImportType] = useState<'csv' | 'json' | 'auto'>('auto');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedPreview, setImportedPreview] = useState<DrugItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCreateDrug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genericName.trim() || !persianName.trim()) {
      alert('لطفاً نام ژنریک و نام فارسی دارو را وارد فرمایید.');
      return;
    }

    const brands = brandNamesText
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const dosages = dosagesText
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const dosageNumbers = dosages
      .map((d) => parseFloat(d))
      .filter((n) => !isNaN(n));

    const lookAlikes = lookAlikesText
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const abbrevs = abbreviationsText
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const formLabels = selectedForms.map((key) => {
      const found = DOSAGE_FORMS.find((df) => df.key === key);
      return found ? `${found.labelPersian} (${found.labelEnglish})` : key;
    });

    const newDrug: DrugItem = {
      id: `custom_${Date.now()}_${genericName.toLowerCase().replace(/\s+/g, '_')}`,
      genericName: genericName.trim(),
      persianName: persianName.trim(),
      brandNames: brands.length > 0 ? brands : [genericName.trim()],
      forms: formLabels.length > 0 ? formLabels : ['قرص (Tablet)'],
      formKeys: selectedForms.length > 0 ? selectedForms : ['tab'],
      dosages: dosages.length > 0 ? dosages : ['500mg'],
      dosageNumbers: dosageNumbers.length > 0 ? dosageNumbers : [500],
      category,
      specialties: selectedSpecialties,
      lookAlikes: lookAlikes.length > 0 ? lookAlikes : undefined,
      commonPrescriptionAbbreviations: abbrevs.length > 0 ? abbrevs : undefined,
      instructions: instructions.trim() || undefined,
      storageConditions: storageConditions.trim() || undefined,
      isCustom: true,
    };

    onAddDrug(newDrug);
    alert(`داروی "${newDrug.genericName}" با موفقیت به پایگاه داده اضافه شد.`);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const isCsv = fileName.endsWith('.csv') || fileName.endsWith('.tsv') || fileName.endsWith('.txt');
    const isJson = fileName.endsWith('.json');

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result as string;
        setImportText(text);
        if (isCsv) {
          setImportType('csv');
          processImportContent(text, 'csv');
        } else if (isJson) {
          setImportType('json');
          processImportContent(text, 'json');
        } else {
          processImportContent(text, 'auto');
        }
      } catch (err: any) {
        setImportError('خطا در خواندن فایل: ' + err.message);
      }
    };
    reader.readAsText(file);
    // Reset file input so same file can be re-selected if needed
    e.target.value = '';
  };

  const processImportContent = (content: string, type: 'csv' | 'json' | 'auto' = importType) => {
    setImportError(null);
    setImportStatus(null);
    setImportedPreview([]);

    const trimmed = content.trim();
    if (!trimmed) {
      setImportError('لطفاً ابتدا فایل را انتخاب کنید یا متن CSV/JSON را در کادر وارد نمایید.');
      return;
    }

    // Determine whether to parse as JSON or CSV
    const shouldParseAsJson = type === 'json' || (type === 'auto' && (trimmed.startsWith('[') || trimmed.startsWith('{')));

    if (shouldParseAsJson) {
      try {
        const parsed = JSON.parse(trimmed);
        const items: DrugItem[] = Array.isArray(parsed) ? parsed : [parsed];
        const validItems = items.filter((it) => it.genericName && it.persianName);
        if (validItems.length === 0) {
          throw new Error('هیچ داروی معتبری در فایل یا متن JSON یافت نشد. فیلدهای genericName و persianName الزامی هستند.');
        }
        onImportDrugs(validItems);
        setImportedPreview(validItems.slice(0, 5));
        setImportStatus(`تعداد ${validItems.length} دارو با موفقیت از فایل JSON به پایگاه داده افزوده و همگام شد.`);
      } catch (err: any) {
        setImportError('خطا در تحلیل ساختار JSON: ' + (err.message || 'فرمت نامعتبر'));
      }
    } else {
      // Parse as CSV
      try {
        const result = csvToDrugs(trimmed);
        if (result.drugs.length === 0) {
          throw new Error(result.errors.length > 0 ? result.errors[0] : 'هیچ ردیف دارویی معتبری در فایل CSV شناسایی نشد.');
        }
        onImportDrugs(result.drugs);
        setImportedPreview(result.drugs.slice(0, 5));
        const extraNote = result.errors.length > 0 ? ` (${result.errors.length} ردیف نامعتبر نادیده گرفته شد)` : '';
        setImportStatus(`تعداد ${result.drugs.length} دارو با موفقیت از فایل CSV به پایگاه داده افزوده و ذخیره گردید.${extraNote}`);
      } catch (err: any) {
        setImportError('خطا در تحلیل ساختار CSV: ' + (err.message || 'فرمت نامعتبر'));
      }
    }
  };

  const handleDownloadBackupJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(drugs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `pharmacy_database_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDownloadBackupCSV = () => {
    const csvContent = drugsToCSV(drugs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `pharmacy_database_excel_backup_${Date.now()}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSampleCSV = () => {
    const sampleCsv = getSampleCSVTemplate();
    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', 'sample_drugs_template.csv');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      id="database-manager-backdrop"
    >
      <div 
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl text-slate-900 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="database-manager-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center shadow-2xs">
            <Database className="w-6 h-6 text-cyan-700" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              مدیریت و بارگذاری پایگاه داده دارویی
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              تعداد فعلی: <strong className="text-emerald-700 font-bold">{drugs.length} دارو</strong> در حافظه محلی
            </p>
          </div>
        </div>

        {/* Sub Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-6 flex-wrap">
          <button
            onClick={() => setActiveSubTab('add')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'add'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ افزودن داروی جدید دستی</span>
          </button>

          <button
            onClick={() => setActiveSubTab('import')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'import'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>بارگذاری دسته جمعی (CSV اکسل و JSON)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('backup')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'backup'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>پشتیبان‌گیری و بازنشانی</span>
          </button>
        </div>

        {/* TAB 1: ADD NEW DRUG MANUALLY */}
        {activeSubTab === 'add' && (
          <form onSubmit={handleCreateDrug} className="space-y-4">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  نام ژنریک به انگلیسی (الزامی): *
                </label>
                <input
                  type="text"
                  required
                  value={genericName}
                  onChange={(e) => setGenericName(e.target.value)}
                  placeholder="مثلا: Farmentin یا Co-Amoxiclav"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  نام فارسی دارو (الزامی): *
                </label>
                <input
                  type="text"
                  required
                  value={persianName}
                  onChange={(e) => setPersianName(e.target.value)}
                  placeholder="مثلا: کوآموکسی کلاو (فارمنتین)"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                نام‌های برند ایرانی و تجاری (با ویرگول یا کاما جدا کنید):
              </label>
              <input
                type="text"
                value={brandNamesText}
                onChange={(e) => setBrandNamesText(e.target.value)}
                placeholder="مثلا: Farmentin, Klavocillin, Augmentin, فارمنتین"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                اشکال دارویی موجود (می‌توانید چند مورد انتخاب کنید):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DOSAGE_FORMS.filter((f) => f.key !== 'all').map((f) => {
                  const isChecked = selectedForms.includes(f.key);
                  return (
                    <label
                      key={f.key}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer select-none transition-colors ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedForms([...selectedForms, f.key]);
                          } else {
                            setSelectedForms(selectedForms.filter((k) => k !== f.key));
                          }
                        }}
                        className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                      />
                      <span>{f.labelPersian}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  دوزها و مقادیر (با کاما جدا کنید):
                </label>
                <input
                  type="text"
                  value={dosagesText}
                  onChange={(e) => setDosagesText(e.target.value)}
                  placeholder="مثلا: 250mg, 500mg, 625mg"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  دسته‌بندی درمانی:
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                >
                  {CATEGORIES.filter((c) => c !== 'همه دسته‌ها').map((cat, idx) => (
                    <option key={idx} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  داروهای مشابه با خطر اشتباه (LASA):
                </label>
                <input
                  type="text"
                  value={lookAlikesText}
                  onChange={(e) => setLookAlikesText(e.target.value)}
                  placeholder="مثلا: Ampicillin, Amoxapine"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  نمونه اختصار در نسخه:
                </label>
                <input
                  type="text"
                  value={abbreviationsText}
                  onChange={(e) => setAbbreviationsText(e.target.value)}
                  placeholder="مثلا: Tab Farmentin 625 No 20 BD"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                نکات نسخه‌پیچی و راهنمای مصرف به بیمار:
              </label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={2}
                placeholder="مثلا: همراه با غذا میل شود. دوره درمان کامل گردد..."
                className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
              >
                ثبت و ذخیره دارو در دیتابیس
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: IMPORT CSV / JSON */}
        {activeSubTab === 'import' && (
          <div className="space-y-5">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  بارگذاری از فایل CSV یا اکسل (Excel)
                </h4>
                <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">
                  می‌توانید لیست داروهای خود را از نرم‌افزار اکسل (Excel) با پسوند <strong>CSV.</strong> ذخیره کرده و مستقیماً بارگذاری فرمایید.
                </p>
              </div>
              <button
                onClick={handleDownloadSampleCSV}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shadow-2xs"
                title="دانلود قالب اکسل جهت پر کردن داده‌ها"
              >
                <Download className="w-4 h-4 text-emerald-700" />
                <span>دانلود نمونه فایل اکسل (CSV)</span>
              </button>
            </div>

            {/* File Upload Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50 hover:bg-emerald-50/30 transition-all group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.json,.tsv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Upload className="w-8 h-8 text-slate-400 group-hover:text-emerald-600 mx-auto mb-2 transition-colors" />
              <span className="text-sm font-bold text-slate-800 block">
                انتخاب فایل CSV (اکسل) یا JSON از کامپیوتر یا موبایل
              </span>
              <span className="text-xs text-slate-500 font-medium">پشتیبانی از فایل‌های CSV. ، TXT. و JSON.</span>
            </div>

            {/* Paste Text & Format Selection */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                <label className="text-xs font-bold text-slate-700">
                  یا متن داده‌ها را مستقیماً در این کادر الصاق (Paste) نمایید:
                </label>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportType('auto')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                      importType === 'auto'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    تشخیص خودکار
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportType('csv')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                      importType === 'csv'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    فرمت CSV (اکسل)
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportType('json')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                      importType === 'json'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    فرمت JSON
                  </button>
                </div>
              </div>

              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  importType === 'json'
                    ? `[
  {
    "genericName": "Metformin",
    "persianName": "متفورمین",
    "brandNames": ["Glucophage"],
    "forms": ["قرص (Tablet)"],
    "dosages": ["500mg", "1000mg"],
    "category": "داروهای غدد، دیابت و تیروئید"
  }
]`
                    : `نام ژنریک,نام فارسی,برندهای تجاری,اشکال دارویی,دوزها,دسته‌بندی درمانی
Farmentin,کوآموکسی کلاو (فارمنتین),Augmentin; Klavocillin,قرص; سوسپانسیون,375mg; 625mg,آنتی بیوتیک و ضد عفونت
Metformin,متفورمین,Glucophage; Metohexal,قرص,500mg; 1000mg,داروهای غدد، دیابت و تیروئید`
                }
                rows={7}
                className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-mono outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left shadow-xs"
                dir="ltr"
              />
            </div>

            {importStatus && (
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl text-xs text-emerald-800 font-medium flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">{importStatus}</p>
                  {importedPreview.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {importedPreview.map((d, i) => (
                        <span key={i} className="bg-white border border-emerald-200 text-emerald-900 px-2 py-0.5 rounded-md text-xs font-semibold">
                          {d.genericName} ({d.persianName})
                        </span>
                      ))}
                      {importedPreview.length >= 5 && (
                        <span className="text-emerald-700 text-xs py-0.5 px-1 font-medium">و موارد دیگر...</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {importError && (
              <div className="bg-rose-50 border border-rose-200 p-3.5 rounded-xl text-xs text-rose-800 font-medium flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600" />
                <span>{importError}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => processImportContent(importText, importType)}
                disabled={!importText.trim()}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-40 shadow-sm"
              >
                اعمال و بارگذاری در پایگاه داده
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: BACKUP & RESET */}
        {activeSubTab === 'backup' && (
          <div className="space-y-4">
            {/* Export Full ZIP Project & Database */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-700" />
                  دانلود بسته کامل سورس کد + کل دیتابیس (فایل ZIP)
                </h4>
                <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">
                  شامل تمام ۹,۰۱۵ قلم دارو، سورس کامل وب‌اپ، کدهای فرانت‌اند و بک‌اند، مناسب برای بیلد مستقیم <strong>APK اندروید</strong> با Capacitor / Cordova یا ران محلی.
                </p>
              </div>
              <a
                href="/api/download-project-zip"
                download="rx_pharmacy_full_app_and_database.zip"
                className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>دانلود ZIP پروژه (۱.۱MB)</span>
              </a>
            </div>

            {/* Export CSV */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  دریافت خروجی اکسل / CSV (پیشنهادی)
                </h4>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  خروجی کامل دیتابیس ({drugs.length} دارو) در قالب فایل CSV استاندارد با کدگذاری UTF-8 (سازگار با نرم‌افزار اکسل و Google Sheets).
                </p>
              </div>
              <button
                onClick={handleDownloadBackupCSV}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>دانلود فایل CSV اکسل</span>
              </button>
            </div>

            {/* Export JSON */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-cyan-700" />
                  دریافت فایل پشتیبان JSON
                </h4>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  پشتیبان‌گیری کامل از پایگاه داده در قالب داده‌های ساختاریافته JSON جهت انتقال به سیستم‌های دیگر.
                </p>
              </div>
              <button
                onClick={handleDownloadBackupJSON}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition-colors shadow-2xs whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-slate-600" />
                <span>دانلود پشتیبان JSON</span>
              </button>
            </div>

            {/* Reset to initial */}
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-6">
              <div>
                <h4 className="text-sm font-bold text-rose-900">
                  بازنشانی به پایگاه داده اولیه
                </h4>
                <p className="text-xs text-slate-600 mt-1 font-medium">
                  تمام تغییرات و داروهای سفارشی حذف و دیتابیس جامع اولیه بازگردانی می‌شود.
                </p>
              </div>
              <button
                onClick={() => {
                  if (confirm('آیا از بازنشانی کامل دیتابیس به نسخه پیش‌فرض اطمینان دارید؟')) {
                    onResetDatabase();
                    alert('پایگاه داده به حالت اولیه بازگردانده شد.');
                  }
                }}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>بازنشانی پیش‌فرض</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
