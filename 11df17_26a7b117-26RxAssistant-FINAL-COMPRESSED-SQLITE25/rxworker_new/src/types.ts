export interface DrugItem {
  id: string;
  genericName: string;
  persianName: string;
  brandNames: string[];
  forms: string[];
  formKeys: string[];
  dosages: string[];
  dosageNumbers: number[];
  category: string;
  specialties: string[];
  lookAlikes?: string[];
  commonPrescriptionAbbreviations?: string[];
  instructions?: string;
  storageConditions?: string;
  pregnancyCategory?: string;
  isCustom?: boolean;
}

export type LetterMatchMode = 'anywhere' | 'starts_with' | 'ends_with' | 'pattern' | 'fuzzy';

export interface FilterCriteria {
  form: string; // 'all' or specific form key (e.g. 'tab', 'cap', 'syr')
  lettersQuery: string;
  letterMode: LetterMatchMode;
  dosageQuery: string;
  specialty: string;
  category: string;
  onlyLASA: boolean;
}

export interface SearchResultItem {
  drug: DrugItem;
  score: number;
  matchReasons: string[];
  matchedIn: ('generic' | 'brand' | 'persian' | 'dosage' | 'form' | 'abbreviation')[];
  matchedBrandName?: string;
}

export interface PrescriptionAIAnalysis {
  candidateDrugs: {
    drugName: string;
    genericName: string;
    form: string;
    dosage: string;
    frequency?: string;
    quantity?: string;
    confidence: number;
    explanation: string;
    lasaAlert?: string;
  }[];
  transcription: string;
  doctorSpecialtyHypothesis?: string;
  clinicalNotes?: string;
}

export interface DosageFormOption {
  key: string;
  labelPersian: string;
  labelEnglish: string;
  iconName: string;
  abbreviations: string[];
}

export type UserRole = 'pharmacist' | 'technician' | 'trainee' | 'admin';

export interface PharmacyUser {
  id: string;
  username: string;
  passwordHash: string; // Stored hash or password string
  fullName: string;
  role: UserRole;
  personnelCode?: string;
  avatarBg?: string;
  createdAt: string;
  lastLogin?: string;
  activeSessionToken?: string;
  lastActiveIpOrDevice?: string;
  isActive?: boolean;
  subscriptionExpiresAt?: string;
  subscriptionNote?: string;
}

export interface AuthSession {
  user: PharmacyUser;
  token: string;
  loginTime: string;
}
