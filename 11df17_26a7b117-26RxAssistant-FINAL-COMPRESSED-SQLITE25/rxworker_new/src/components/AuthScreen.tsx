import React, { useState } from 'react';
import { Pill, Lock, User, KeyRound, LogIn, ShieldCheck, Eye, EyeOff, AlertCircle, CheckCircle2, PhoneCall, Sparkles, ShieldAlert, Laptop, Smartphone } from 'lucide-react';
import { AuthSession } from '../types';
import { authenticateUser } from '../utils/authService';

interface AuthScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
  kickReason?: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess, kickReason }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'subscription'>('login');
  
  // Login fields
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  // Status feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(kickReason || null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password.trim()) {
      setErrorMsg('لطفاً نام کاربری و کلمه عبور اختصاصی خود را وارد فرمایید.');
      return;
    }

    setLoading(true);
    try {
      const res = await authenticateUser(username.trim(), password.trim());
      setLoading(false);
      if (res.success && res.session) {
        onLoginSuccess(res.session);
      } else {
        setErrorMsg(res.message || 'نام کاربری یا رمز عبور اشتباه است.');
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMsg('خطا در ارتباط با سرور سامانه.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 selection:bg-emerald-500 selection:text-white" dir="rtl">
      
      {/* Background Subtle Gradient & Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-md">
        
        {/* Main Header Brand & Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl overflow-hidden shadow-2xl shadow-emerald-500/30 mb-3.5 group hover:scale-105 transition-transform border border-emerald-400/40">
            <img
              src="/artifacts/app_logo_icon.png"
              alt="Rx Assistant App Icon"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            سامانه هوشمند نسخه‌خوان Rx
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5 font-medium">
            پنل ورود اختصاصی مشترکین و تکنسین‌های داروخانه
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          
          {/* Mode Switch Tabs */}
          <div className="flex bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800/70 mb-6">
            <button
              type="button"
              onClick={() => { setActiveTab('login'); setErrorMsg(null); }}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>ورود با نام کاربری</span>
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('subscription'); setErrorMsg(null); }}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'subscription'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>دریافت اشتراک / پشتیبانی</span>
            </button>
          </div>

          {/* Feedback Messages */}
          {errorMsg && (
            <div className="mb-5 bg-rose-950/70 border border-rose-500/50 p-4 rounded-2xl text-xs text-rose-200 font-medium flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMsg}</div>
            </div>
          )}

          {/* TAB 1: LOGIN FORM */}
          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  نام کاربری (Username):
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="نام کاربری اشتراک شما"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-3.5 py-3 text-sm text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono transition-all"
                    dir="ltr"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-300 block">
                    کلمه عبور اختصاصی (Password):
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-11 py-3 text-sm text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono tracking-wider transition-all"
                    dir="ltr"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                  <span>مرا در این دستگاه به خاطر بسپار</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 disabled:opacity-50 mt-3 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'در حال تایید نشست و اعتبارسنجی...' : 'ورود امن به سامانه'}</span>
              </button>

              {/* Single Device Policy Notice */}
              <div className="mt-4 p-3 bg-slate-950/90 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-slate-300 font-bold block mb-0.5">امنیت لاگین تک‌دستگاه (Single-Device):</strong>
                  استفاده همزمان دو کاربر با یک نام کاربری مجاز نیست. در صورت ورود با دستگاه دوم، نشست دستگاه قبلی خودکار غیرفعال می‌گردد.
                </div>
              </div>

            </form>
          ) : (
            /* TAB 2: SUBSCRIPTION & SUPPORT INFO */
            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl">
                <h3 className="font-bold text-sm text-emerald-400 flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4" />
                  <span>نحوه فعال‌سازی حساب و خرید لایسنس</span>
                </h3>
                <p className="text-slate-300">
                  این نرم‌افزار به صورت لایسنس اختصاصی برای داروخانه‌ها، مسئولین فنی و تکنسین‌های دارویی فعال می‌شود.
                </p>
              </div>

              <div className="space-y-2.5 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2 text-slate-200 font-bold">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>راه‌های ارتباطی جهت تهیه اشتراک:</span>
                </div>
                <div className="text-slate-400 space-y-1 pr-6 font-medium">
                  <p>• ارتباط با مدیر سامانه جهت صدور نام کاربری و کلمه عبور اختصاصی</p>
                  <p>• پشتیبانی آنلاین و فعال‌سازی فوری حساب تکنسین</p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 text-slate-400 pt-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>سازگار با موبایل و تبلت</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-teal-400" />
                  <span>سازگار با رایانه و ویندوز</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-colors cursor-pointer text-xs mt-2"
              >
                بازگشت به فرم ورود
              </button>
            </div>
          )}

        </div>

        {/* Footer Security Notice */}
        <div className="text-center mt-6 text-xs text-slate-500 flex items-center justify-center gap-1.5 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>امنیت و رمزنگاری نشست‌ها با اتصال محافظت‌شده سرور</span>
        </div>

      </div>

    </div>
  );
};
