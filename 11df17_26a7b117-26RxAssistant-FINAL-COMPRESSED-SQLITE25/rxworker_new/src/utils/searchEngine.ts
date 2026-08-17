import { DrugItem, FilterCriteria, SearchResultItem } from '../types';

/**
 * Normalizes Persian and English text for resilient searching
 */
export function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[ۀة]/g, 'ه')
    .replace(/[‌]/g, ' ') // zero width non-joiner
    .replace(/\s+/g, ' ');
}

/**
 * Character substitution mapping for common handwritten / optical confusion
 */
const CONFUSION_MAP: Record<string, string[]> = {
  'c': ['e', 'o', 'k'],
  'e': ['c', 'o', 'a'],
  'm': ['rn', 'nn', 'in'],
  'rn': ['m'],
  'cl': ['d'],
  'd': ['cl', 'b', 'p'],
  'u': ['v', 'w', 'n'],
  'v': ['u', 'w'],
  'l': ['i', '1', 't', 'j'],
  'i': ['l', '1', 'j', 'e'],
  'p': ['b', 'd', 'q'],
  'b': ['p', 'd', 'v'],
  'f': ['ph'],
  'ph': ['f'],
  'x': ['ks', 'z'],
  'z': ['s', 'x'],
  's': ['c', 'z'],
  'k': ['c', 'q'],
};

/**
 * Checks if a target string matches a wildcard pattern (e.g. "A*x*", "Am_x_cin", "C...in")
 */
export function matchesPattern(target: string, pattern: string): boolean {
  if (!pattern) return true;
  const cleanTarget = normalizeText(target);
  let regexPattern = pattern
    .trim()
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // escape regex special chars
    .replace(/\\\*/g, '.*') // '*' -> '.*'
    .replace(/\\_/g, '.') // '_' -> any single char
    .replace(/\\\?/g, '.') // '?' -> any single char
    .replace(/\s+/g, '.*'); // space -> gap

  try {
    const regex = new RegExp(`^${regexPattern}$`, 'i');
    if (regex.test(cleanTarget)) return true;
    // Also try substring pattern
    const subRegex = new RegExp(regexPattern, 'i');
    return subRegex.test(cleanTarget);
  } catch {
    return cleanTarget.includes(normalizeText(pattern));
  }
}

/**
 * Calculates fuzzy similarity score (0 to 100) between query and target
 */
export function calculateFuzzyScore(query: string, target: string): number {
  const q = normalizeText(query);
  const t = normalizeText(target);
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 90;
  if (t.includes(q)) return 75;

  // Check sub-sequence match
  let qIdx = 0;
  let matches = 0;
  for (let i = 0; i < t.length && qIdx < q.length; i++) {
    if (t[i] === q[qIdx]) {
      matches++;
      qIdx++;
    } else {
      // Check confusion map
      const char = q[qIdx];
      const alternatives = CONFUSION_MAP[char] || [];
      if (alternatives.some((alt) => t.substring(i, i + alt.length) === alt)) {
        matches += 0.8;
        qIdx++;
      }
    }
  }

  if (qIdx === q.length) {
    const ratio = (matches / Math.max(q.length, t.length)) * 70;
    return Math.min(85, Math.round(ratio + 30));
  }

  // Levenshtein ratio
  const distance = levenshteinDistance(q, t);
  const maxLen = Math.max(q.length, t.length);
  const similarity = Math.max(0, 1 - distance / maxLen);
  return Math.round(similarity * 60);
}

function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }
  return dp[m][n];
}

/**
 * Searches the medication database using multifaceted criteria
 */

const normalizedCache = new WeakMap<DrugItem, { generic: string; persian: string; brands: { raw: string; norm: string }[]; abbrevs: string[]; dosages: string[] }>();
function getNormalized(drug: DrugItem) {
  let cached = normalizedCache.get(drug);
  if (!cached) {
    cached = {
      generic: normalizeText(drug.genericName),
      persian: normalizeText(drug.persianName),
      brands: drug.brandNames.map((raw) => ({ raw, norm: normalizeText(raw) })),
      abbrevs: (drug.commonPrescriptionAbbreviations || []).map(normalizeText),
      dosages: drug.dosages.map(normalizeText),
    };
    normalizedCache.set(drug, cached);
  }
  return cached;
}

export function searchDrugs(drugs: DrugItem[], criteria: FilterCriteria): SearchResultItem[] {
  const { form, lettersQuery, letterMode, dosageQuery, specialty, category, onlyLASA } = criteria;
  const rawLetters = normalizeText(lettersQuery);
  const rawDosage = normalizeText(dosageQuery);

  const results: SearchResultItem[] = [];

  for (const drug of drugs) {
    let score = 0;
    const matchReasons: string[] = [];
    const matchedIn: SearchResultItem['matchedIn'] = [];
    let matchedBrandName: string | undefined;

    // 1. Form filter
    if (form && form !== 'all') {
      const hasForm = drug.formKeys.includes(form);
      if (!hasForm) {
        // If user explicitly picked a form and drug doesn't have it, skip
        continue;
      }
      score += 25;
      matchReasons.push(`شکل دارویی منطبق (${form})`);
      matchedIn.push('form');
    }

    // 2. Specialty filter
    if (specialty && specialty !== 'همه تخصص‌ها') {
      if (!drug.specialties.includes(specialty)) {
        continue;
      }
      score += 15;
    }

    // 3. Category filter
    if (category && category !== 'همه دسته‌ها') {
      if (drug.category !== category) {
        continue;
      }
      score += 15;
    }

    // 4. Only LASA filter
    if (onlyLASA) {
      if (!drug.lookAlikes || drug.lookAlikes.length === 0) {
        continue;
      }
    }

    // 5. Dosage matching
    if (rawDosage) {
      const parsedNum = parseFloat(rawDosage);
      const exactMatch = getNormalized(drug).dosages.some((d) => d.includes(rawDosage));
      const numMatch = !isNaN(parsedNum) && drug.dosageNumbers.some((dn) => dn === parsedNum || dn.toString().startsWith(rawDosage));

      if (exactMatch) {
        score += 35;
        matchReasons.push(`دوز منطبق: ${rawDosage}`);
        matchedIn.push('dosage');
      } else if (numMatch) {
        score += 25;
        matchReasons.push(`دوز عددی منطبق: ${parsedNum}`);
        matchedIn.push('dosage');
      } else {
        // If user gave a specific dosage that doesn't match at all, penalize
        score -= 20;
      }
    }

    // 6. Letters matching (Generic, Brands, Persian, Abbreviations)
    if (rawLetters) {
      const normalized = getNormalized(drug);
      const genericNorm = normalized.generic;
      const persianNorm = normalized.persian;
      const brandsNorm = normalized.brands;
      const abbrevsNorm = normalized.abbrevs;

      let letterMatchFound = false;

      // Mode: starts_with
      if (letterMode === 'starts_with') {
        if (genericNorm.startsWith(rawLetters)) {
          score += 60;
          matchReasons.push(`شروع نام ژنریک با "${rawLetters}"`);
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (persianNorm.startsWith(rawLetters)) {
          score += 55;
          matchReasons.push(`شروع نام فارسی با "${rawLetters}"`);
          matchedIn.push('persian');
          letterMatchFound = true;
        } else {
          const matchingBrand = brandsNorm.find((b) => b.norm.startsWith(rawLetters));
          if (matchingBrand) {
            score += 50;
            matchReasons.push(`شروع نام برند (${matchingBrand.raw}) با "${rawLetters}"`);
            matchedIn.push('brand');
            matchedBrandName = matchingBrand.raw;
            letterMatchFound = true;
          }
        }
      }
      // Mode: ends_with
      else if (letterMode === 'ends_with') {
        if (genericNorm.endsWith(rawLetters)) {
          score += 55;
          matchReasons.push(`پایان نام ژنریک با "${rawLetters}"`);
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (persianNorm.endsWith(rawLetters)) {
          score += 50;
          matchReasons.push(`پایان نام فارسی با "${rawLetters}"`);
          matchedIn.push('persian');
          letterMatchFound = true;
        } else {
          const matchingBrand = brandsNorm.find((b) => b.norm.endsWith(rawLetters));
          if (matchingBrand) {
            score += 45;
            matchReasons.push(`پایان نام برند (${matchingBrand.raw}) با "${rawLetters}"`);
            matchedIn.push('brand');
            matchedBrandName = matchingBrand.raw;
            letterMatchFound = true;
          }
        }
      }
      // Mode: pattern
      else if (letterMode === 'pattern') {
        if (matchesPattern(drug.genericName, rawLetters)) {
          score += 65;
          matchReasons.push(`انطباق با الگوی "${rawLetters}" در نام ژنریک`);
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (matchesPattern(drug.persianName, rawLetters)) {
          score += 55;
          matchReasons.push(`انطباق با الگوی "${rawLetters}" در نام فارسی`);
          matchedIn.push('persian');
          letterMatchFound = true;
        } else {
          const matchingBrand = brandsNorm.find((b) => matchesPattern(b.raw, rawLetters));
          if (matchingBrand) {
            score += 50;
            matchReasons.push(`انطباق با الگوی "${rawLetters}" در برند ${matchingBrand.raw}`);
            matchedIn.push('brand');
            matchedBrandName = matchingBrand.raw;
            letterMatchFound = true;
          }
        }
      }
      // Mode: fuzzy
      else if (letterMode === 'fuzzy') {
        const genScore = calculateFuzzyScore(rawLetters, genericNorm);
        const perScore = calculateFuzzyScore(rawLetters, persianNorm);
        let bestBrandScore = 0;
        let bestBrandName: string | undefined;

        for (const b of brandsNorm) {
          const bScore = calculateFuzzyScore(rawLetters, b.norm);
          if (bScore > bestBrandScore) {
            bestBrandScore = bScore;
            bestBrandName = b.raw;
          }
        }

        const maxFuzzy = Math.max(genScore, perScore, bestBrandScore);
        if (maxFuzzy >= 40) {
          score += maxFuzzy;
          letterMatchFound = true;
          if (genScore === maxFuzzy) {
            matchReasons.push(`تشابه فازی بالا با ژنریک (${genScore}٪)`);
            matchedIn.push('generic');
          } else if (bestBrandScore === maxFuzzy && bestBrandName) {
            matchReasons.push(`تشابه فازی با برند ${bestBrandName} (${bestBrandScore}٪)`);
            matchedIn.push('brand');
            matchedBrandName = bestBrandName;
          } else {
            matchReasons.push(`تشابه فازی با نام فارسی (${perScore}٪)`);
            matchedIn.push('persian');
          }
        }
      }
      // Mode: anywhere (default)
      else {
        if (genericNorm === rawLetters) {
          score += 80;
          matchReasons.push('انطباق دقیق با نام ژنریک');
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (genericNorm.startsWith(rawLetters)) {
          score += 60;
          matchReasons.push(`شروع با "${rawLetters}"`);
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (genericNorm.includes(rawLetters)) {
          score += 45;
          matchReasons.push(`شامل عبارت "${rawLetters}" در ژنریک`);
          matchedIn.push('generic');
          letterMatchFound = true;
        } else if (persianNorm.includes(rawLetters)) {
          score += 40;
          matchReasons.push(`شامل عبارت "${rawLetters}" در نام فارسی`);
          matchedIn.push('persian');
          letterMatchFound = true;
        } else {
          const matchingBrand = brandsNorm.find((b) => b.norm.includes(rawLetters));
          if (matchingBrand) {
            score += 45;
            matchReasons.push(`شامل "${rawLetters}" در برند ${matchingBrand.raw}`);
            matchedIn.push('brand');
            matchedBrandName = matchingBrand.raw;
            letterMatchFound = true;
          } else {
            // Check prescription abbreviations
            const matchAbbrev = abbrevsNorm.find((a) => a.includes(rawLetters));
            if (matchAbbrev) {
              score += 35;
              matchReasons.push(`انطباق با اختصار نسخه‌ای: ${matchAbbrev}`);
              matchedIn.push('abbreviation');
              letterMatchFound = true;
            }
          }
        }
      }

      // If user typed letters but nothing matched, skip this drug
      if (!letterMatchFound) {
        continue;
      }
    } else {
      // If no letters were typed, baseline score
      score += 10;
    }

    // Add bonus for LASA awareness
    if (drug.lookAlikes && drug.lookAlikes.length > 0) {
      score += 2;
    }

    results.push({
      drug,
      score,
      matchReasons,
      matchedIn,
      matchedBrandName,
    });
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);
  return results;
}
