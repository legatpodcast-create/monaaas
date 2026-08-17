import React, { useState, useEffect, lazy, Suspense } from 'react';
import { DrugItem, PharmacyUser, AuthSession } from './types';
import { Navbar, ActiveTab } from './components/Navbar';
import { INITIAL_USERS } from './data/initialUsers';
const StepByStepWizard = lazy(() => import('./components/StepByStepWizard').then(m => ({ default: m.StepByStepWizard })));
const DrugCatalog = lazy(() => import('./components/DrugCatalog').then(m => ({ default: m.DrugCatalog })));
const AIPrescriptionAssistant = lazy(() => import('./components/AIPrescriptionAssistant').then(m => ({ default: m.AIPrescriptionAssistant })));
const LASAGuide = lazy(() => import('./components/LASAGuide').then(m => ({ default: m.LASAGuide })));
import { DrugDetailModal } from './components/DrugDetailModal';
import { DatabaseManagerModal } from './components/DatabaseManagerModal';
import { UserManagerModal } from './components/UserManagerModal';
import { AuthScreen } from './components/AuthScreen';
import { fetchServerDrugs, saveServerDrugs } from './utils/apiService';
import { getCachedDrugs, cacheDrugs } from './utils/drugIndexedDb';
import { Capacitor } from '@capacitor/core';
import { getCurrentSession, logoutCurrentUser, saveCurrentSession, validateActiveSession } from './utils/authService';
import { Pill, ShieldCheck, HeartPulse, Sparkles } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'pharmacy_technician_drugs_v1';

// Load the large drug database only when the app starts instead of blocking the initial bundle.
async function loadInitialDrugDatabase(): Promise<DrugItem[]> {
  const module = await import('./data/drugsData');
  return module.INITIAL_DRUGS_DATABASE;
}

export default function App() {
  // Authentication session state
  const [session, setSession] = useState<AuthSession | null>(() => getCurrentSession() || { user: INITIAL_USERS[0], token: 'offline-auto-login', loginTime: new Date().toISOString() });
  const [kickReason, setKickReason] = useState<string | null>(null);
  const [isUserManagerOpen, setIsUserManagerOpen] = useState<boolean>(false);

  const [drugs, setDrugs] = useState<DrugItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load drugs from localStorage, using initial dataset.', e);
    }
    return [];
  });
  const [isLoadingDrugs, setIsLoadingDrugs] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<ActiveTab>('wizard');
  const [selectedDrug, setSelectedDrug] = useState<DrugItem | null>(null);
  const [isDbModalOpen, setIsDbModalOpen] = useState<boolean>(false);

  // Context passed into AI tab from Wizard
  const [aiContext, setAiContext] = useState<{ letters: string; form: string; dosage: string }>({
    letters: '',
    form: 'all',
    dosage: '',
  });

  // Lazy load the 4MB+ drug database after the UI becomes available.
  useEffect(() => {
    if (drugs.length === 0) {
      getCachedDrugs().then((cached) => {
        if (cached) {
          setDrugs(cached);
          setIsLoadingDrugs(false);
          return;
        }
        loadInitialDrugDatabase().then((data) => {
          setDrugs(data);
          cacheDrugs(data);
          setIsLoadingDrugs(false);
        });
      });
    }
  }, []);

  // Sync with centralized database on mount (Fetch from server first)
  useEffect(() => {
    let isMounted = true;
    async function syncWithServer() {
      // Native/offline builds should start instantly from the bundled/local database.
      if (Capacitor.isNativePlatform()) { setIsLoadingDrugs(false); return; }
      setIsLoadingDrugs(true);
      const serverDrugs = await fetchServerDrugs();
      if (!isMounted) return;

      if (serverDrugs && serverDrugs.length > 0) {
        setDrugs(serverDrugs);
        try {
          // Store in localStorage if small enough, ignore quota error if large (9000+ items)
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serverDrugs));
        } catch (storageErr) {
          console.warn('LocalStorage full or quota exceeded, relying on in-memory & server cache.');
        }
      } else {
        // If server is empty, initialize server with default
        loadInitialDrugDatabase().then(saveServerDrugs);
      }
      setIsLoadingDrugs(false);
    }
    syncWithServer();
    return () => { isMounted = false; };
  }, []);

  // Sync helper
  const updateDrugsAndSync = (newDrugs: DrugItem[] | ((prev: DrugItem[]) => DrugItem[])) => {
    setDrugs((prev) => {
      const updated = typeof newDrugs === 'function' ? newDrugs(prev) : newDrugs;
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      } catch (storageErr) {
        console.warn('LocalStorage quota exceeded on save.');
      }
      if (!Capacitor.isNativePlatform()) void saveServerDrugs(updated);
      return updated;
    });
  };

  // Heartbeat Single-Device Session Check (Every 7 seconds)
  // Ensures that if another device logs in with the same credentials, this device is immediately kicked out
  useEffect(() => {
    if (!session) return;

    const checkSession = async () => {
      try {
        const res = await validateActiveSession(session.user.id, session.token);
        if (res && res.valid === false) {
          // Kicked out due to concurrent login, disablement, or expiry
          saveCurrentSession(null);
          setSession(null);
          setKickReason(res.message || 'نشست شما منقضی شده است یا در دستگاه دیگری وارد شده‌اید.');
        }
      } catch (err) {
        console.error('Session check failed:', err);
      }
    };

    // Check once immediately
    checkSession();

    // Check periodically
    const interval = setInterval(checkSession, 7000);
    return () => clearInterval(interval);
  }, [session]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setKickReason(null);
    setSession(newSession);
  };

  const handleLogout = async () => {
    await logoutCurrentUser();
    setSession(null);
    setKickReason(null);
  };

  const handleSwitchUser = (newUser: PharmacyUser) => {
    const newSession: AuthSession = {
      user: newUser,
      token: `token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      loginTime: new Date().toISOString()
    };
    saveCurrentSession(newSession);
    setSession(newSession);
    setKickReason(null);
  };

  const handleAddDrug = (newDrug: DrugItem) => {
    updateDrugsAndSync((prev) => [newDrug, ...prev]);
  };

  const handleImportDrugs = (importedList: DrugItem[]) => {
    updateDrugsAndSync((prev) => {
      const existingIds = new Set(prev.map((d) => d.id));
      const newItems = importedList.filter((d) => !existingIds.has(d.id));
      return [...newItems, ...prev];
    });
  };

  const handleReplaceDatabase = (newDb: DrugItem[]) => {
    updateDrugsAndSync(newDb);
  };

  const handleResetDatabase = () => {
    updateDrugsAndSync(INITIAL_DRUGS_DATABASE);
  };

  const handleSelectDrugByName = (name: string) => {
    const clean = name.toLowerCase().trim();
    const found = drugs.find(
      (d) =>
        d.genericName.toLowerCase().includes(clean) ||
        d.persianName.toLowerCase().includes(clean) ||
        d.brandNames.some((b) => b.toLowerCase().includes(clean))
    );
    if (found) {
      setSelectedDrug(found);
    } else {
      setActiveTab('catalog');
    }
  };

  const handleOpenAIWithContext = (letters: string, form: string, dosage: string) => {
    setAiContext({ letters, form, dosage });
    setActiveTab('ai');
  };

  // Login removed: application starts directly in offline mode
  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white" dir="rtl">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'database') {
            setIsDbModalOpen(true);
          } else {
            setActiveTab(tab);
          }
        }}
        totalDrugsCount={drugs.length}
        onResetWizard={() => {}}
        currentUser={session.user}
        onOpenUserManager={() => setIsUserManagerOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Suspense fallback={<div className="py-12 text-center text-slate-500">در حال بارگذاری سریع بخش...</div>}>
        
        {/* TAB 1: STEP-BY-STEP QUESTION WIZARD */}
        {activeTab === 'wizard' && (
          <StepByStepWizard
            drugs={drugs}
            onSelectDrug={(drug) => setSelectedDrug(drug)}
            onOpenAIWithContext={handleOpenAIWithContext}
          />
        )}

        {/* TAB 2: AI PRESCRIPTION ASSISTANT */}
        {activeTab === 'ai' && (
          <AIPrescriptionAssistant
            drugs={drugs}
            initialLetters={aiContext.letters}
            initialForm={aiContext.form}
            initialDosage={aiContext.dosage}
            onSelectDrugByName={handleSelectDrugByName}
          />
        )}

        {/* TAB 3: COMPLETE DRUG CATALOG */}
        {activeTab === 'catalog' && (
          <DrugCatalog
            drugs={drugs}
            onSelectDrug={(drug) => setSelectedDrug(drug)}
            onOpenAddModal={() => setIsDbModalOpen(true)}
          />
        )}

        {/* TAB 4: LASA SAFETY CENTER */}
        {activeTab === 'lasa' && (
          <LASAGuide
            drugs={drugs}
            onSelectDrug={(drug) => setSelectedDrug(drug)}
          />
        )}

        </Suspense>
      </main>

      {/* Drug Detail Modal */}
      <DrugDetailModal
        drug={selectedDrug}
        onClose={() => setSelectedDrug(null)}
        onSelectRelatedDrug={handleSelectDrugByName}
      />

      {/* Database Management Modal */}
      <DatabaseManagerModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        drugs={drugs}
        onAddDrug={handleAddDrug}
        onImportDrugs={handleImportDrugs}
        onReplaceDatabase={handleReplaceDatabase}
        onResetDatabase={handleResetDatabase}
      />

      {/* User / Staff Management Modal */}
      <UserManagerModal
        isOpen={isUserManagerOpen}
        onClose={() => setIsUserManagerOpen(false)}
        currentUser={session.user}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white text-slate-500 text-xs py-8 mt-12 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <Pill className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <span className="font-bold text-slate-800">
                  سامانه هوشمند دستیار تکنسین داروخانه و نسخه‌خوانی
                </span>
                <p className="text-[11px] text-slate-500">
                  پشتیبانی از نام‌های ژنریک، برندهای دارویی ایران، اشکال، دوزها و هشدارهای تشابه اسمی
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-[11px] text-slate-600">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>بررسی ایمنی LASA</span>
              </span>
              <span className="flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-rose-500" />
                <span>منطبق با فارماکوپه ایران</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>موتور جستجوی فازی و هوش مصنوعی</span>
              </span>
            </div>

          </div>
        </div>
      </footer>

    </div>
  );
}
