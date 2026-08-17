import { PharmacyUser } from '../types';

export const INITIAL_USERS: PharmacyUser[] = [
  {
    id: 'user_admin_01',
    username: 'admin',
    passwordHash: '123456',
    fullName: 'دکتر مسعود امینی',
    role: 'admin',
    personnelCode: 'RX-101',
    avatarBg: 'from-emerald-600 to-teal-700',
    createdAt: '2026-01-01T08:00:00.000Z',
    lastLogin: '2026-08-14T08:30:00.000Z'
  },
  {
    id: 'user_pharmacist_02',
    username: 'dr_rezaei',
    passwordHash: '123456',
    fullName: 'دکتر نیلوفر رضایی',
    role: 'pharmacist',
    personnelCode: 'RX-102',
    avatarBg: 'from-teal-600 to-cyan-700',
    createdAt: '2026-01-15T09:00:00.000Z',
    lastLogin: '2026-08-13T14:15:00.000Z'
  },
  {
    id: 'user_tech_03',
    username: 'tech_sara',
    passwordHash: '123456',
    fullName: 'سارا محمدی',
    role: 'technician',
    personnelCode: 'TECH-401',
    avatarBg: 'from-blue-600 to-indigo-700',
    createdAt: '2026-02-01T10:00:00.000Z',
    lastLogin: '2026-08-14T07:45:00.000Z'
  },
  {
    id: 'user_tech_04',
    username: 'tech_ali',
    passwordHash: '123456',
    fullName: 'علی کاظمی',
    role: 'technician',
    personnelCode: 'TECH-402',
    avatarBg: 'from-amber-600 to-orange-700',
    createdAt: '2026-03-10T11:00:00.000Z',
    lastLogin: '2026-08-12T16:20:00.000Z'
  }
];

export const ROLE_LABELS: Record<string, { label: string; badgeColor: string; description: string }> = {
  admin: {
    label: 'مدیر داروخانه / داروساز موسس',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'دسترسی کامل مدیریتی، تعریف پرسنل و ویرایش پایگاه داده'
  },
  pharmacist: {
    label: 'دکتر داروساز مسئول فنی',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    description: 'تایید نهایی نسخه‌ها، بررسی تداخلات و مشاوره دارویی'
  },
  technician: {
    label: 'تکنسین دارویی و نسخه‌پیچ',
    badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
    description: 'نسخه‌خوانی، جمع‌آوری اقلام دارویی و تطبیق اختصارات'
  },
  trainee: {
    label: 'کارآموز / دستیار داروخانه',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'آموزش نسخه‌خوانی، آشنایی با اشکال دارویی و جستجوی اقلام'
  }
};
