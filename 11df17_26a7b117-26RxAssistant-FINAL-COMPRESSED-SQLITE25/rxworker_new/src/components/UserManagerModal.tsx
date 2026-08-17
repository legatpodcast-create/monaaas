import React, { useState, useEffect } from 'react';
import { 
  X, 
  Users, 
  UserPlus, 
  ShieldCheck, 
  KeyRound, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  UserCheck, 
  Lock,
  RefreshCw,
  LogOut,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Smartphone,
  ShieldAlert
} from 'lucide-react';
import { PharmacyUser, UserRole } from '../types';
import { 
  fetchServerUsers, 
  registerServerUser, 
  deleteServerUser, 
  changeServerUserPassword,
  toggleServerUserActive
} from '../utils/authService';
import { ROLE_LABELS } from '../data/initialUsers';

interface UserManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PharmacyUser;
  onSwitchUser: (user: PharmacyUser) => void;
  onLogout: () => void;
}

export const UserManagerModal: React.FC<UserManagerModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSwitchUser,
  onLogout
}) => {
  const [users, setUsers] = useState<PharmacyUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'security'>('list');

  // New user form state
  const [newUsername, setNewUsername] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [newFullName, setNewFullName] = useState<string>('');
  const [newRole, setNewRole] = useState<UserRole>('technician');
  const [newPersonnelCode, setNewPersonnelCode] = useState<string>('');
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string>('');
  const [subscriptionNote, setSubscriptionNote] = useState<string>('');

  // Change password state
  const [selectedUserForPass, setSelectedUserForPass] = useState<string>(currentUser.id);
  const [newPassVal, setNewPassVal] = useState<string>('');
  
  // Feedback
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshUserList = async () => {
    setLoading(true);
    const serverUsers = await fetchServerUsers();
    setUsers(serverUsers);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      refreshUserList();
      setStatusMsg(null);
      setErrorMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    const res = await registerServerUser({
      username: newUsername,
      password: newPassword,
      fullName: newFullName,
      role: newRole,
      personnelCode: newPersonnelCode || undefined,
      subscriptionExpiresAt: subscriptionExpiresAt || undefined,
      subscriptionNote: subscriptionNote || undefined,
    });

    if (res.success && res.user) {
      setStatusMsg(`کاربر «${res.user.fullName}» با موفقیت افزوده شد.`);
      setNewUsername('');
      setNewPassword('');
      setNewFullName('');
      setNewPersonnelCode('');
      setSubscriptionExpiresAt('');
      setSubscriptionNote('');
      await refreshUserList();
      setActiveTab('list');
    } else {
      setErrorMsg(res.message || 'خطا در ثبت کاربر.');
    }
  };

  const handleDeleteUser = async (user: PharmacyUser) => {
    if (user.id === currentUser.id) {
      alert('نمی‌توانید کاربری که هم‌اکنون با آن وارد شده‌اید را حذف کنید.');
      return;
    }
    if (confirm(`آیا از حذف حساب کاربری «${user.fullName}» مطمئن هستید؟`)) {
      const res = await deleteServerUser(user.id);
      if (res.success) {
        await refreshUserList();
        setStatusMsg('کاربر با موفقیت حذف گردید.');
      } else {
        setErrorMsg(res.message || 'امکان حذف کاربر وجود ندارد.');
      }
    }
  };

  const handleToggleActive = async (user: PharmacyUser) => {
    const newStatus = user.isActive === false ? true : false;
    const res = await toggleServerUserActive(user.id, newStatus);
    if (res.success) {
      await refreshUserList();
      setStatusMsg(newStatus ? `حساب ${user.fullName} فعال شد.` : `حساب ${user.fullName} غیرفعال شد.`);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    const res = await changeServerUserPassword(selectedUserForPass, newPassVal);
    if (res.success) {
      setStatusMsg('رمز عبور کاربر با موفقیت به‌روزرسانی شد.');
      setNewPassVal('');
      await refreshUserList();
    } else {
      setErrorMsg(res.message || 'خطا در تغییر رمز عبور.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      id="user-manager-backdrop"
      dir="rtl"
    >
      <div 
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-3xl shadow-2xl text-slate-900 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        id="user-manager-modal"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shadow-2xs">
              <Users className="w-6 h-6 text-emerald-700" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                مدیریت پرسنل و لایسنس کاربران
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                کاربر فعال: <strong className="text-emerald-700 font-bold">{currentUser.fullName}</strong> ({ROLE_LABELS[currentUser.role]?.label || currentUser.role})
              </p>
            </div>
          </div>

          <button
            onClick={refreshUserList}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>به‌روزرسانی</span>
          </button>
        </div>

        {/* Security Rule Notice Banner */}
        <div className="mb-5 bg-amber-50 border border-amber-200/80 p-3.5 rounded-2xl text-xs text-amber-900 font-medium flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>قانون امنیت لایسنس:</strong> هر حساب کاربری فقط روی یک دستگاه فعال است. ورود همزمان با همان نام کاربری در دستگاه دوم، خودکار دستگاه قبلی را خارج می‌کند.
          </div>
        </div>

        {/* Sub Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-6 flex-wrap">
          <button
            onClick={() => { setActiveTab('list'); setStatusMsg(null); setErrorMsg(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'list'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>لیست کاربران و اشتراک‌ها ({users.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('add'); setStatusMsg(null); setErrorMsg(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'add'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>+ صدور دسترسی / کاربر جدید</span>
          </button>

          <button
            onClick={() => { setActiveTab('security'); setStatusMsg(null); setErrorMsg(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'security'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>تغییر رمز عبور</span>
          </button>
        </div>

        {/* Feedback Banners */}
        {statusMsg && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-800 font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: USERS LIST */}
        {activeTab === 'list' && (
          <div className="space-y-3">
            {users.map((u) => {
              const roleMeta = ROLE_LABELS[u.role] || { label: u.role, badgeColor: 'bg-slate-100 text-slate-800 border-slate-200' };
              const isCurrent = u.id === currentUser.id;
              const isExpired = u.subscriptionExpiresAt && new Date(u.subscriptionExpiresAt) < new Date();
              const isDisabled = u.isActive === false;

              return (
                <div
                  key={u.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-emerald-50/50 border-emerald-300 shadow-2xs'
                      : isDisabled
                      ? 'bg-slate-100 border-slate-200 opacity-60'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3 overflow-hidden">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${u.avatarBg || 'from-emerald-600 to-teal-700'} text-white flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-xs mt-0.5`}>
                      {u.fullName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{u.fullName}</span>
                        {isCurrent && (
                          <span className="bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                            شما (کاربر فعال)
                          </span>
                        )}
                        <span className={`text-[11px] px-2 py-0.5 rounded-md border font-semibold ${roleMeta.badgeColor}`}>
                          {roleMeta.label}
                        </span>
                        {isDisabled && (
                          <span className="bg-rose-100 text-rose-800 text-[10px] px-2 py-0.5 rounded font-bold border border-rose-200">
                            غیرفعال
                          </span>
                        )}
                        {isExpired && (
                          <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded font-bold border border-amber-200">
                            اشتراک منقضی
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono" dir="ltr">
                        <span>Username: <strong>{u.username}</strong></span>
                        {u.personnelCode && (
                          <span className="text-slate-400">| Code: {u.personnelCode}</span>
                        )}
                        {u.subscriptionNote && (
                          <span className="text-slate-600 font-sans" dir="rtl">({u.subscriptionNote})</span>
                        )}
                      </div>

                      {u.lastActiveIpOrDevice && (
                        <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                          <Smartphone className="w-3 h-3 text-slate-400" />
                          <span>آخرین دستگاه متصل: {u.lastActiveIpOrDevice.substring(0, 35)}...</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                    
                    {/* Toggle Active/Inactive */}
                    {!isCurrent && (
                      <button
                        onClick={() => handleToggleActive(u)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                          u.isActive !== false
                            ? 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                        title={u.isActive !== false ? 'غیرفعال‌سازی حساب' : 'فعال‌سازی حساب'}
                      >
                        {u.isActive !== false ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                      </button>
                    )}

                    {!isCurrent && (
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="حذف کامل حساب کاربری"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: ADD NEW USER / ISSUE LICENSE */}
        {activeTab === 'add' && (
          <form onSubmit={handleAddUser} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                نام و نام خانوادگی پرسنل / مشترک: *
              </label>
              <input
                type="text"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="مثلا: دکتر پریسا رحیمی یا محمد باقری"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  نام کاربری انگلیسی (Username): *
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="مثلا: dr_rahimi"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  کلمه عبور اختصاصی (Password): *
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="حداقل ۴ کاراکتر"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  سمت و نقش در داروخانه:
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                >
                  <option value="pharmacist">دکتر داروساز مسئول فنی</option>
                  <option value="technician">تکنسین دارویی و نسخه‌پیچ</option>
                  <option value="trainee">کارآموز / دستیار داروخانه</option>
                  <option value="admin">مدیر داروخانه</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  کد پرسنلی / شماره نظام پزشکی (اختیاری):
                </label>
                <input
                  type="text"
                  value={newPersonnelCode}
                  onChange={(e) => setNewPersonnelCode(e.target.value)}
                  placeholder="مثلا: RX-205 یا TECH-3"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  تاریخ پایان اشتراک (اختیاری - خالی برای نامحدود):
                </label>
                <input
                  type="date"
                  value={subscriptionExpiresAt}
                  onChange={(e) => setSubscriptionExpiresAt(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  یادداشت اشتراک / شماره فاکتور:
                </label>
                <input
                  type="text"
                  value={subscriptionNote}
                  onChange={(e) => setSubscriptionNote(e.target.value)}
                  placeholder="مثلا: اشتراک ۳ ماهه نسخه موبایل"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                ثبت و صدور دسترسی کاربر
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: CHANGE PASSWORD */}
        {activeTab === 'security' && (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                انتخاب کاربر جهت تغییر کلمه عبور:
              </label>
              <select
                value={selectedUserForPass}
                onChange={(e) => setSelectedUserForPass(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.username}) - {ROLE_LABELS[u.role]?.label || u.role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                کلمه عبور جدید: *
              </label>
              <input
                type="password"
                value={newPassVal}
                onChange={(e) => setNewPassVal(e.target.value)}
                placeholder="حداقل ۴ کاراکتر وارد کنید"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-left font-mono shadow-xs"
                dir="ltr"
                required
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                ذخیره کلمه عبور جدید
              </button>
            </div>
          </form>
        )}

        {/* Footer with logout option */}
        <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => {
              if (confirm('آیا مایل به خروج از حساب کاربری هستید؟')) {
                onLogout();
                onClose();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج از حساب ({currentUser.username})</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>

      </div>
    </div>
  );
};
