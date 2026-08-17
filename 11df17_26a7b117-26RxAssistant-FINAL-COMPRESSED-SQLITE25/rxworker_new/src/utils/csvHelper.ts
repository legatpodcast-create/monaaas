import { DrugItem } from '../types';
import { DOSAGE_FORMS } from '../data/formsData';

// RFC 4180 compliant CSV line parser supporting quoted fields and embedded commas/newlines
export function parseCSV(csvText: string, delimiter?: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, ''); // Remove UTF-8 BOM if present
  if (!cleanText.trim()) return [];

  // Auto-detect delimiter if not specified
  if (!delimiter) {
    const firstLine = cleanText.split(/\r?\n/)[0] || '';
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semicolonCount = (firstLine.match(/;/g) || []).length;
    const tabCount = (firstLine.match(/\t/g) || []).length;
    if (tabCount > commaCount && tabCount > semicolonCount) {
      delimiter = '\t';
    } else if (semicolonCount > commaCount) {
      delimiter = ';';
    } else {
      delimiter = ',';
    }
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  while (i < cleanText.length) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          // Escaped quote ("")
          currentField += '"';
          i += 2;
          continue;
        } else {
          // Closing quote
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        currentField += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
        i++;
        continue;
      } else if (char === '\r') {
        if (nextChar === '\n') {
          i++; // Skip \r in \r\n
        }
        currentRow.push(currentField.trim());
        currentField = '';
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        i++;
        continue;
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        currentField = '';
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        i++;
        continue;
      } else {
        currentField += char;
        i++;
        continue;
      }
    }
  }

  // Add the last field and row if any
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

// Convert a single CSV cell with proper escaping
function escapeCSVField(value: any): string {
  if (value === null || value === undefined) return '""';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes(';') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

// Map textual forms to formKeys
function inferFormKeys(forms: string[]): string[] {
  const keys = new Set<string>();
  const combined = forms.join(' ').toLowerCase();

  for (const df of DOSAGE_FORMS) {
    if (df.key === 'all') continue;
    if (combined.includes(df.key) || combined.includes(df.labelPersian.toLowerCase())) {
      keys.add(df.key);
    }
    for (const abbr of df.abbreviations) {
      if (combined.includes(abbr.toLowerCase())) {
        keys.add(df.key);
      }
    }
  }

  if (keys.size === 0) {
    keys.add('tab'); // Default fallback
  }

  return Array.from(keys);
}

// Extract numeric dosage values
function inferDosageNumbers(dosages: string[]): number[] {
  const numbers: number[] = [];
  for (const d of dosages) {
    const match = d.match(/(\d+(\.\d+)?)/);
    if (match) {
      const val = parseFloat(match[1]);
      if (!isNaN(val) && !numbers.includes(val)) {
        numbers.push(val);
      }
    }
  }
  return numbers.length > 0 ? numbers : [500];
}

// Convert DrugItem array to UTF-8 CSV string with BOM
export function drugsToCSV(drugs: DrugItem[]): string {
  const headers = [
    'نام ژنریک (Generic Name)',
    'نام فارسی (Persian Name)',
    'برندهای تجاری (Brand Names)',
    'اشکال دارویی (Dosage Forms)',
    'دوزها (Dosages)',
    'دسته‌بندی درمانی (Category)',
    'تخصص‌های مرتبط (Specialties)',
    'داروهای تشابه اسمی (Look Alikes - LASA)',
    'اختصارات نسخه (Prescription Abbreviations)',
    'نکات مصرف و مشاوره (Instructions)',
    'شرایط نگهداری (Storage Conditions)',
    'رده بارداری (Pregnancy Category)'
  ];

  const rows: string[] = [];
  rows.push(headers.map(escapeCSVField).join(','));

  for (const drug of drugs) {
    const row = [
      drug.genericName || '',
      drug.persianName || '',
      (drug.brandNames || []).join('; '),
      (drug.forms || []).join('; '),
      (drug.dosages || []).join('; '),
      drug.category || '',
      (drug.specialties || []).join('; '),
      (drug.lookAlikes || []).join('; '),
      (drug.commonPrescriptionAbbreviations || []).join('; '),
      drug.instructions || '',
      drug.storageConditions || '',
      drug.pregnancyCategory || ''
    ];
    rows.push(row.map(escapeCSVField).join(','));
  }

  // Prepend UTF-8 BOM (\uFEFF) for Persian character support in Excel
  return '\uFEFF' + rows.join('\r\n');
}

// Parse imported CSV text into DrugItem array
export function csvToDrugs(csvText: string): { drugs: DrugItem[]; errors: string[] } {
  const parsedRows = parseCSV(csvText);
  if (parsedRows.length === 0) {
    return { drugs: [], errors: ['فایل یا متن CSV خالی است.'] };
  }

  const headerRow = parsedRows[0].map((h) => h.toLowerCase().trim());
  const dataRows = parsedRows.slice(1);

  // Column Index Resolvers
  const getColIndex = (aliases: string[]): number => {
    return headerRow.findIndex((col) =>
      aliases.some((alias) => col.includes(alias.toLowerCase()))
    );
  };

  const genericCol = getColIndex(['generic', 'نام ژنریک', 'ژنریک', 'drug_name', 'دارو']);
  const persianCol = getColIndex(['persian', 'نام فارسی', 'فارسی']);
  const brandsCol = getColIndex(['brand', 'برند', 'تجاری', 'نام‌های تجاری']);
  const formsCol = getColIndex(['form', 'شکل', 'اشکال', 'dosage_form']);
  const dosagesCol = getColIndex(['dosage', 'دوز', 'مقدار', 'dose']);
  const categoryCol = getColIndex(['category', 'دسته', 'گروه', 'دسته‌بندی']);
  const specialtiesCol = getColIndex(['specialt', 'تخصص', 'پزشک']);
  const lookAlikesCol = getColIndex(['look', 'lasa', 'مشابه', 'تشابه']);
  const abbreviationsCol = getColIndex(['abbreviation', 'abbr', 'اختصار', 'نسخه']);
  const instructionsCol = getColIndex(['instruction', 'دستور', 'نکات', 'مشاوره', 'usage']);
  const storageCol = getColIndex(['storage', 'نگهداری', 'شرایط نگهداری']);
  const pregnancyCol = getColIndex(['pregnancy', 'بارداری', 'رده بارداری']);

  const drugs: DrugItem[] = [];
  const errors: string[] = [];

  dataRows.forEach((row, index) => {
    // If row is completely empty, skip
    if (row.every((cell) => !cell || cell.trim() === '')) return;

    // Resolve Generic Name (fallback to column 0 if header matching failed)
    const rawGeneric = genericCol !== -1 ? row[genericCol] : row[0];
    const rawPersian = persianCol !== -1 ? row[persianCol] : row[1];

    if (!rawGeneric || !rawGeneric.trim()) {
      errors.push(`ردیف ${index + 2}: نام ژنریک موجود نیست و نادیده گرفته شد.`);
      return;
    }

    const genericName = rawGeneric.trim();
    const persianName = (rawPersian && rawPersian.trim()) ? rawPersian.trim() : genericName;

    // Split multi-value fields (handles semicolons, pipes, or newlines)
    const parseList = (val?: string): string[] => {
      if (!val) return [];
      return val
        .split(/[;|\n،]/)
        .map((s) => s.trim())
        .filter(Boolean);
    };

    const rawBrands = brandsCol !== -1 ? row[brandsCol] : '';
    const brandNames = parseList(rawBrands);
    if (brandNames.length === 0) {
      brandNames.push(genericName);
    }

    const rawForms = formsCol !== -1 ? row[formsCol] : '';
    const forms = parseList(rawForms);
    const validForms = forms.length > 0 ? forms : ['قرص (Tablet)'];
    const formKeys = inferFormKeys(validForms);

    const rawDosages = dosagesCol !== -1 ? row[dosagesCol] : '';
    const dosages = parseList(rawDosages);
    const validDosages = dosages.length > 0 ? dosages : ['500mg'];
    const dosageNumbers = inferDosageNumbers(validDosages);

    const category = categoryCol !== -1 && row[categoryCol] ? row[categoryCol].trim() : 'سایر داروهای تخصصی';

    const rawSpecialties = specialtiesCol !== -1 ? row[specialtiesCol] : '';
    const specialties = parseList(rawSpecialties);
    const validSpecialties = specialties.length > 0 ? specialties : ['عمومی و اورژانس'];

    const rawLookAlikes = lookAlikesCol !== -1 ? row[lookAlikesCol] : '';
    const lookAlikes = parseList(rawLookAlikes);

    const rawAbbr = abbreviationsCol !== -1 ? row[abbreviationsCol] : '';
    const commonPrescriptionAbbreviations = parseList(rawAbbr);

    const instructions = instructionsCol !== -1 && row[instructionsCol] ? row[instructionsCol].trim() : undefined;
    const storageConditions = storageCol !== -1 && row[storageCol] ? row[storageCol].trim() : undefined;
    const pregnancyCategory = pregnancyCol !== -1 && row[pregnancyCol] ? row[pregnancyCol].trim() : undefined;

    const drugItem: DrugItem = {
      id: `csv_${Date.now()}_${index}_${genericName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      genericName,
      persianName,
      brandNames,
      forms: validForms,
      formKeys,
      dosages: validDosages,
      dosageNumbers,
      category,
      specialties: validSpecialties,
      lookAlikes: lookAlikes.length > 0 ? lookAlikes : undefined,
      commonPrescriptionAbbreviations: commonPrescriptionAbbreviations.length > 0 ? commonPrescriptionAbbreviations : undefined,
      instructions,
      storageConditions,
      pregnancyCategory,
      isCustom: true,
    };

    drugs.push(drugItem);
  });

  return { drugs, errors };
}

// Generate a sample CSV template for users to download and fill in Excel
export function getSampleCSVTemplate(): string {
  const headers = [
    'نام ژنریک (Generic Name)',
    'نام فارسی (Persian Name)',
    'برندهای تجاری (Brand Names)',
    'اشکال دارویی (Dosage Forms)',
    'دوزها (Dosages)',
    'دسته‌بندی درمانی (Category)',
    'تخصص‌های مرتبط (Specialties)',
    'داروهای تشابه اسمی (Look Alikes - LASA)',
    'اختصارات نسخه (Prescription Abbreviations)',
    'نکات مصرف و مشاوره (Instructions)',
    'شرایط نگهداری (Storage Conditions)',
    'رده بارداری (Pregnancy Category)'
  ];

  const sampleRow1 = [
    'Co-Amoxiclav',
    'کوآموکسی کلاو (فارمنتین)',
    'Farmentin; Klavocillin; Augmentin; فارمنتین',
    'قرص (Tablet); سوسپانسیون (Suspension)',
    '375mg; 625mg; 156mg/5ml; 312mg/5ml',
    'آنتی بیوتیک و ضد عفونت',
    'عفونی; عمومی و اورژانس; کودکان',
    'Amoxicillin; Cloxacillin',
    'Tab Farmentin 625 No 20 BD; Susp Co-Amox 312 TDS',
    'همراه با وعده غذایی میل شود تا عوارض گوارشی کاهش یابد.',
    'دمای زیر ۲۵ درجه، سوسپانسیون پس از ساخت در یخچال نگهداری شود',
    'B'
  ];

  const sampleRow2 = [
    'Metformin',
    'متفورمین (گلوکوفاژ)',
    'Glucophage; Metohexal; متفورمین آریا',
    'قرص (Tablet)',
    '500mg; 1000mg',
    'داروهای غدد، دیابت و تیروئید',
    'غدد و دیابت; داخلی; عمومی و اورژانس',
    'Metoprolol; Methotrexate',
    'Tab Metformin 500 No 60 BD بعد از غذا',
    'بهتر است همراه یا بلافاصله پس از غذا مصرف شود.',
    'دمای اتاق زیر ۲۵ درجه، دور از رطوبت',
    'B'
  ];

  const sampleRow3 = [
    'Amlodipine',
    'آملودیپین (نورواسک)',
    'Norvasc; Amlopres; آملوپرس',
    'قرص (Tablet)',
    '5mg; 10mg',
    'داروهای قلب و عروق و فشار خون',
    'قلب و عروق; داخلی',
    'Amiloride; Amiodarone',
    'Tab Amlodipine 5 No 30 Daily',
    'در صورت ورم مچ پا به پزشک اطلاع داده شود.',
    'دمای اتاق دور از نور مستقیم',
    'C'
  ];

  const rows = [
    headers.map(escapeCSVField).join(','),
    sampleRow1.map(escapeCSVField).join(','),
    sampleRow2.map(escapeCSVField).join(','),
    sampleRow3.map(escapeCSVField).join(',')
  ];

  return '\uFEFF' + rows.join('\r\n');
}
