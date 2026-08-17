import React from 'react';
import { Pill, Sparkles, BookOpen, ShieldAlert, Database, Search, User, LogOut, ShieldCheck, ChevronDown } from 'lucide-react';
import { PharmacyUser } from '../types';
import { ROLE_LABELS } from '../data/initialUsers';

export type ActiveTab = 'wizard' | 'catalog' | 'ai' | 'lasa' | 'database';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  totalDrugsCount: number;
  onResetWizard: () => void;
  currentUser?: PharmacyUser | null;
  onOpenUserManager?: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  totalDrugsCount,
  onResetWizard,
  currentUser,
  onOpenUserManager,
  onLogout,
}) => {
  const roleInfo = currentUser ? ROLE_LABELS[currentUser.role] : null;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-3">
          
          {/* Brand / Logo */}
          <div 
            onClick={() => { setActiveTab('wizard'); onResetWizard(); }}
            className="flex items-center gap-3 cursor-pointer group select-none flex-shrink-0"
            id="brand-logo-btn"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Pill className="w-5 h-5 sm:w-6 sm:h-6 text-white stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                  دستیار نسخه‌خوانی
                </span>
                <span className="bg-emerald-50 text-emerald-700 text-xs px-2 py-0.5 rounded-full border border-emerald-200 font-semibold hidden md:inline">
                  Rx Assistant
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden xl:block font-medium">
                سامانه هوشمند تشخیص داروها برای تکنسین‌های داروخانه
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1 scrollbar-none">
            <button
              id="nav-wizard-tab"
              onClick={() => setActiveTab('wizard')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === 'wizard'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>دستیار گام‌به‌گام</span>
            </button>

            <button
              id="nav-ai-tab"
              onClick={() => setActiveTab('ai')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === 'ai'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Sparkles className={`w-4 h-4 ${activeTab === 'ai' ? 'text-white' : 'text-indigo-600'}`} />
              <span>تحلیلگر هوش مصنوعی</span>
            </button>

            <button
              id="nav-catalog-tab"
              onClick={() => setActiveTab('catalog')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === 'catalog'
                  ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/20 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">پایگاه جامع داروها</span>
              <span className="sm:hidden">بانک داروها</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                activeTab === 'catalog' ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {totalDrugsCount}
              </span>
            </button>

            <button
              id="nav-lasa-tab"
              onClick={() => setActiveTab('lasa')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === 'lasa'
                  ? 'bg-amber-600 text-white shadow-sm shadow-amber-600/20 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className={`w-4 h-4 ${activeTab === 'lasa' ? 'text-white' : 'text-amber-600'}`} />
              <span className="hidden md:inline">هشدارهای LASA</span>
              <span className="md:hidden">LASA</span>
            </button>

            <button
              id="nav-database-tab"
              onClick={() => setActiveTab('database')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === 'database'
                  ? 'bg-slate-800 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="بارگذاری و ویرایش دیتا بیس اختصاصی"
            >
              <Database className={`w-4 h-4 ${activeTab === 'database' ? 'text-white' : 'text-teal-600'}`} />
              <span className="hidden lg:inline">مدیریت دیتابیس</span>
            </button>
          </nav>

          {/* User Account / Profile Badge */}
          {currentUser && (
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={onOpenUserManager}
                className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all text-right group shadow-2xs cursor-pointer"
                title="مدیریت پرسنل و حساب کاربری"
              >
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${currentUser.avatarBg || 'from-emerald-600 to-teal-700'} text-white flex items-center justify-center font-bold text-xs shadow-xs`}>
                  {currentUser.fullName.charAt(0)}
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors flex items-center gap-1">
                    <span>{currentUser.fullName}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {roleInfo?.label ? roleInfo.label.split(' ')[0] : currentUser.username}
                  </div>
                </div>
              </button>

              <button
                onClick={onLogout}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                title="خروج از حساب کاربری"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      </div>
    </header>
  );
};

