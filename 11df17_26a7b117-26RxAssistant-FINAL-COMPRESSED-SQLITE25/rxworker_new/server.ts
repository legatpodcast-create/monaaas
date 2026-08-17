import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const USERS_DB_FILE = path.join(process.cwd(), 'users_database.json');
const DRUGS_DB_FILE = path.join(process.cwd(), 'drugs_database.json');

// Default initial users if file doesn't exist
const DEFAULT_USERS = [
  {
    id: 'user_admin_01',
    username: 'admin',
    passwordHash: 'admin1234',
    fullName: 'مدیر داروخانه (مدیر سیستم)',
    role: 'admin',
    personnelCode: 'RX-ADMIN',
    avatarBg: 'from-emerald-600 to-teal-700',
    createdAt: '2026-01-01T08:00:00.000Z',
    isActive: true,
    subscriptionNote: 'اشتراک دائمی مدیر',
    activeSessionToken: null,
    lastActiveIpOrDevice: null
  },
  {
    id: 'user_pharmacist_01',
    username: 'dr_rezaei',
    passwordHash: '123456',
    fullName: 'دکتر نیلوفر رضایی',
    role: 'pharmacist',
    personnelCode: 'RX-102',
    avatarBg: 'from-teal-600 to-cyan-700',
    createdAt: '2026-01-15T09:00:00.000Z',
    isActive: true,
    subscriptionExpiresAt: '2027-01-01T00:00:00.000Z',
    subscriptionNote: 'اشتراک سالانه مسئول فنی',
    activeSessionToken: null,
    lastActiveIpOrDevice: null
  },
  {
    id: 'user_tech_01',
    username: 'tech_sara',
    passwordHash: '123456',
    fullName: 'سارا محمدی',
    role: 'technician',
    personnelCode: 'TECH-401',
    avatarBg: 'from-blue-600 to-indigo-700',
    createdAt: '2026-02-01T10:00:00.000Z',
    isActive: true,
    subscriptionExpiresAt: '2026-12-31T00:00:00.000Z',
    subscriptionNote: 'اشتراک تکنسین نسخه‌پیچ',
    activeSessionToken: null,
    lastActiveIpOrDevice: null
  }
];

function loadUsers(): any[] {
  try {
    if (fs.existsSync(USERS_DB_FILE)) {
      const data = fs.readFileSync(USERS_DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading users DB:', err);
  }
  saveUsers(DEFAULT_USERS);
  return DEFAULT_USERS;
}

function saveUsers(users: any[]): boolean {
  try {
    fs.writeFileSync(USERS_DB_FILE, JSON.stringify(users, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error saving users DB:', err);
    return false;
  }
}

function loadDrugs(): any[] {
  try {
    if (fs.existsSync(DRUGS_DB_FILE)) {
      const data = fs.readFileSync(DRUGS_DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading drugs DB:', err);
  }
  return [];
}

function saveDrugs(drugs: any[]): boolean {
  try {
    fs.writeFileSync(DRUGS_DB_FILE, JSON.stringify(drugs, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error saving drugs DB:', err);
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // --- AUTHENTICATION & SINGLE-SESSION ENFORCEMENT ENDPOINTS ---

  // 1. Login Endpoint (Generates new active session token, invalidating any previous device)
  app.post('/api/auth/login', (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'نام کاربری و رمز عبور الزامی است.' });
      }

      const users = loadUsers();
      const cleanUsername = String(username).trim().toLowerCase();
      const userIndex = users.findIndex((u) => u.username.toLowerCase() === cleanUsername);

      if (userIndex === -1) {
        return res.status(401).json({ error: 'کاربری با این نام کاربری یافت نشد. لطفاً با پشتیبانی یا مدیر جهت فعال‌سازی حساب تماس بگیرید.' });
      }

      const user = users[userIndex];

      if (user.passwordHash !== String(password)) {
        return res.status(401).json({ error: 'رمز عبور وارد شده نادرست است.' });
      }

      if (user.isActive === false) {
        return res.status(403).json({ error: 'این حساب کاربری غیرفعال شده است. جهت تمدید اشتراک با مدیر سیستم تماس حاصل فرمایید.' });
      }

      if (user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) < new Date()) {
        return res.status(403).json({ error: 'مهلت اشتراک این حساب کاربری منقضی شده است. لطفاً نسبت به تمدید اقدام نمایید.' });
      }

      // Generate a unique session token for this specific login
      const sessionToken = `sess_${user.id}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      const now = new Date().toISOString();
      const userAgent = req.headers['user-agent'] || 'Web Browser';

      // Update user on server with the new active session token
      users[userIndex] = {
        ...user,
        activeSessionToken: sessionToken,
        lastLogin: now,
        lastActiveIpOrDevice: userAgent.substring(0, 100),
      };

      saveUsers(users);

      const safeUser = { ...users[userIndex] };
      delete safeUser.passwordHash;

      return res.json({
        success: true,
        session: {
          user: safeUser,
          token: sessionToken,
          loginTime: now,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'خطای سرور در ورود به سیستم' });
    }
  });

  // 2. Session Validation Heartbeat (Enforces Single-Device Rule)
  app.post('/api/auth/validate-session', (req, res) => {
    try {
      const { userId, token } = req.body;
      if (!userId || !token) {
        return res.json({ valid: false, reason: 'MISSING_CREDENTIALS', message: 'اطلاعات نشست ارسال نشده است.' });
      }

      const users = loadUsers();
      const user = users.find((u) => u.id === userId);

      if (!user) {
        return res.json({ valid: false, reason: 'USER_NOT_FOUND', message: 'کاربر در پایگاه داده یافت نشد.' });
      }

      if (user.isActive === false) {
        return res.json({ valid: false, reason: 'ACCOUNT_DISABLED', message: 'حساب کاربری شما توسط مدیر غیرفعال شده است.' });
      }

      if (user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) < new Date()) {
        return res.json({ valid: false, reason: 'SUBSCRIPTION_EXPIRED', message: 'مهلت اشتراک شما به پایان رسیده است.' });
      }

      // CRITICAL CHECK: Single-session enforcement
      if (user.activeSessionToken !== token) {
        return res.json({
          valid: false,
          reason: 'CONCURRENT_LOGIN_DETECTED',
          message: 'حساب کاربری شما در دستگاه دیگری وارد شده است. طبق قوانین اشتراک، استفاده همزمان دو کاربر با یک نام کاربری مجاز نیست و نشست شما در این دستگاه پایان یافت.',
        });
      }

      return res.json({ valid: true, user: { ...user, passwordHash: undefined } });
    } catch (err: any) {
      return res.status(500).json({ valid: false, error: err.message });
    }
  });

  // 3. Logout Endpoint
  app.post('/api/auth/logout', (req, res) => {
    try {
      const { userId, token } = req.body;
      const users = loadUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx !== -1 && users[idx].activeSessionToken === token) {
        users[idx].activeSessionToken = null;
        saveUsers(users);
      }
      return res.json({ success: true });
    } catch (err: any) {
      return res.json({ success: false });
    }
  });

  // 4. Get all users (for Admin User Management)
  app.get('/api/auth/users', (req, res) => {
    try {
      const users = loadUsers().map((u) => ({
        ...u,
        hasPassword: !!u.passwordHash,
      }));
      return res.json({ users });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 5. Create new user account (Admin only)
  app.post('/api/auth/users', (req, res) => {
    try {
      const { username, password, fullName, role, personnelCode, subscriptionExpiresAt, subscriptionNote } = req.body;
      if (!username || !password || !fullName) {
        return res.status(400).json({ error: 'نام کاربری، رمز عبور و نام پرسنل الزامی است.' });
      }

      const users = loadUsers();
      const cleanUsername = String(username).trim().toLowerCase();

      if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
        return res.status(400).json({ error: 'این نام کاربری قبلاً در سامانه ثبت شده است.' });
      }

      const roleColors: Record<string, string> = {
        admin: 'from-rose-600 to-red-700',
        pharmacist: 'from-emerald-600 to-teal-700',
        technician: 'from-blue-600 to-indigo-700',
        trainee: 'from-amber-600 to-orange-700',
      };

      const newUser = {
        id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        username: cleanUsername,
        passwordHash: String(password),
        fullName: String(fullName).trim(),
        role: role || 'technician',
        personnelCode: personnelCode ? String(personnelCode).trim() : undefined,
        avatarBg: roleColors[role] || 'from-emerald-600 to-teal-700',
        createdAt: new Date().toISOString(),
        isActive: true,
        subscriptionExpiresAt: subscriptionExpiresAt || null,
        subscriptionNote: subscriptionNote || null,
        activeSessionToken: null,
      };

      users.push(newUser);
      saveUsers(users);

      return res.json({ success: true, user: newUser });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 6. Delete user (Admin only)
  app.delete('/api/auth/users/:id', (req, res) => {
    try {
      const { id } = req.params;
      const users = loadUsers();
      if (users.length <= 1) {
        return res.status(400).json({ error: 'امکان حذف آخرین کاربر سیستم وجود ندارد.' });
      }
      const filtered = users.filter((u) => u.id !== id);
      saveUsers(filtered);
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 7. Change user password
  app.post('/api/auth/users/change-password', (req, res) => {
    try {
      const { userId, newPassword } = req.body;
      if (!newPassword || newPassword.length < 4) {
        return res.status(400).json({ error: 'رمز عبور جدید باید حداقل ۴ کاراکتر باشد.' });
      }
      const users = loadUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) {
        return res.status(404).json({ error: 'کاربر یافت نشد.' });
      }
      users[idx].passwordHash = String(newPassword);
      // Invalidate current session on password change so they must re-login
      users[idx].activeSessionToken = null;
      saveUsers(users);
      return res.json({ success: true, message: 'رمز عبور با موفقیت به‌روزرسانی شد.' });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 8. Toggle user active status / subscription
  app.post('/api/auth/users/toggle-active', (req, res) => {
    try {
      const { userId, isActive } = req.body;
      const users = loadUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) {
        return res.status(404).json({ error: 'کاربر یافت نشد.' });
      }
      users[idx].isActive = !!isActive;
      if (!isActive) {
        users[idx].activeSessionToken = null; // Kick out immediately
      }
      saveUsers(users);
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // --- CENTRALIZED DRUGS DATABASE ENDPOINTS ---

  app.get('/api/drugs', (req, res) => {
    const drugs = loadDrugs();
    res.json({ drugs });
  });

  // Download entire project & database as ZIP
  app.get('/api/download-project-zip', (req, res) => {
    const zipPath = path.join(__dirname, 'public', 'downloads', 'rx_pharmacy_full_app_and_database.zip');
    if (fs.existsSync(zipPath)) {
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="rx_pharmacy_full_app_and_database.zip"');
      return res.sendFile(zipPath);
    }
    return res.status(404).json({ error: 'فایل زیپ در سرور یافت نشد.' });
  });

  // Direct download raw JSON database
  app.get('/api/download-drugs-json', (req, res) => {
    if (fs.existsSync(DRUGS_DB_FILE)) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="drugs_database.json"');
      return res.sendFile(DRUGS_DB_FILE);
    }
    return res.status(404).json({ error: 'فایل دیتابیس در سرور یافت نشد.' });
  });

  app.post('/api/drugs', (req, res) => {
    try {
      const { drugs } = req.body;
      if (!Array.isArray(drugs)) {
        return res.status(400).json({ error: 'فرمت داده‌ها نامعتبر است.' });
      }
      const success = saveDrugs(drugs);
      if (success) {
        return res.json({ success: true, count: drugs.length });
      } else {
        return res.status(500).json({ error: 'خطا در ذخیره‌سازی داده‌ها روی سرور' });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // --- HEALTH & GEMINI AI PRESCRIPTION ENDPOINTS ---
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  let aiClient: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY environment variable is missing.');
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return aiClient;
  }

  app.post('/api/ai/decipher-prescription', async (req, res) => {
    try {
      const { rawText, imageBase64, formHint, dosageHint, specialtyHint } = req.body;

      if (!rawText && !imageBase64) {
        return res.status(400).json({ error: 'لطفاً متن نسخه، حروف خوانده‌شده یا تصویر را ارسال نمایید.' });
      }

      const ai = getGeminiClient();

      const systemInstruction = `شما یک دستیار هوش مصنوعی فوق‌تخصصی نسخه‌خوانی و داروسازی بالینی در داروخانه‌های ایران هستید.
وظیفه شما کمک به تکنسین داروخانه برای رمزگشایی و خواندن خطوط مبهم نسخه، اختصارات پزشکی (مانند BD, TID, QDS, PRN, HS, AC, PC, PO, IM, IV, No)، حروف نامفهوم و پیشنهاد محتمل‌ترین داروهای ژنریک و برندهای رایج در بازار دارویی ایران است.
همواره به هشدارهای خطای نسخه‌خوانی و تشابه اسمی داروها (LASA: Look-Alike Sound-Alike) توجه نمایید.

پاسخ باید دقیق، ساختاریافته و دارای درصد اطمینان منطقی باشد.`;

      const promptParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

      let userPrompt = `لطفاً این نسخه یا سطر دارویی را برای تکنسین داروخانه رمزگشایی و تحلیل کنید:
`;

      if (rawText) {
        userPrompt += `\nمتن/حروف خوانده شده: "${rawText}"`;
      }
      if (formHint && formHint !== 'all') {
        userPrompt += `\nحدس شکل دارویی تکنسین: ${formHint}`;
      }
      if (dosageHint) {
        userPrompt += `\nحدس دوز/قدرت دارویی: ${dosageHint}`;
      }
      if (specialtyHint && specialtyHint !== 'همه تخصص‌ها') {
        userPrompt += `\nتخصص پزشک یا زمینه نسخه: ${specialtyHint}`;
      }

      userPrompt += `\n\nلطفاً داروهای پیشنهادی محتمل را با نام ژنریک، نام برندهای معروف در ایران، شکل دارویی، دوز، نحوه مصرف احتمالی و هشدارهای تشابه اسمی فهرست کنید.`;

      if (imageBase64) {
        const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+]+;base64,/, '');
        promptParts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: cleanBase64,
          },
        });
      }

      promptParts.push({ text: userPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: { parts: promptParts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcription: {
                type: Type.STRING,
                description: 'رونویسی و بازنویسی دقیق خط یا سطر نسخه به انگلیسی استاندارد',
              },
              doctorSpecialtyHypothesis: {
                type: Type.STRING,
                description: 'حدس تخصص پزشک با توجه به ترکیب داروها',
              },
              clinicalNotes: {
                type: Type.STRING,
                description: 'نکات داروسازی، تعاملات دارویی یا راهنمایی تحویل به بیمار به فارسی',
              },
              candidateDrugs: {
                type: Type.ARRAY,
                description: 'لیست داروهای محتمل',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    drugName: {
                      type: Type.STRING,
                      description: 'نام کامل دارو و برندهای ایرانی/خارجی (مثلا Co-Amoxiclav / Farmentin)',
                    },
                    genericName: {
                      type: Type.STRING,
                      description: 'نام ژنریک استاندارد دارو',
                    },
                    form: {
                      type: Type.STRING,
                      description: 'شکل دارویی پیشنهادی (مثلا قرص، کپسول، شربت)',
                    },
                    dosage: {
                      type: Type.STRING,
                      description: 'دوز یا قدرت دارویی (مثلا 625mg)',
                    },
                    frequency: {
                      type: Type.STRING,
                      description: 'دستور مصرف تفسیر شده (مثلا هر ۱۲ ساعت یک عدد بعد از غذا)',
                    },
                    quantity: {
                      type: Type.STRING,
                      description: 'تعداد تجویز شده (مثلا No 20)',
                    },
                    confidence: {
                      type: Type.NUMBER,
                      description: 'میزان اطمینان تشخیصی بین ۰ تا ۱۰۰',
                    },
                    explanation: {
                      type: Type.STRING,
                      description: 'دلیل پیشنهاد و تطابق با حروف و دوز به فارسی',
                    },
                    lasaAlert: {
                      type: Type.STRING,
                      description: 'هشدار داروی مشابه اسمی در صورت وجود',
                    },
                  },
                  required: ['drugName', 'genericName', 'form', 'dosage', 'confidence', 'explanation'],
                },
              },
            },
            required: ['transcription', 'candidateDrugs'],
          },
        },
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);
      return res.json(parsedData);
    } catch (err: any) {
      console.error('Error in /api/ai/decipher-prescription:', err);
      return res.status(500).json({
        error: err.message || 'خطا در پردازش هوش مصنوعی. لطفاً دوباره تلاش فرمایید.',
      });
    }
  });

  // Vite middleware for development & static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pharmacy Technician Assistant server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

