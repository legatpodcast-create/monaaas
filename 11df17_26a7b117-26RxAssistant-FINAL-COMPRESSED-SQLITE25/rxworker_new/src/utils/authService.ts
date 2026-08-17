import { PharmacyUser, AuthSession, UserRole } from '../types';
import { INITIAL_USERS } from '../data/initialUsers';

const SESSION_STORAGE_KEY = 'pharmacy_technician_session_v3';
const USERS_KEY = 'offline_pharmacy_users_v1';

function getUsers(): PharmacyUser[] {
  try {
    const saved = localStorage.getItem(USERS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
  return INITIAL_USERS;
}

function saveUsers(users: PharmacyUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentSession(): AuthSession | null {
  try {
    const saved = localStorage.getItem(SESSION_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch { return null; }
}

export function saveCurrentSession(session: AuthSession | null): void {
  if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_STORAGE_KEY);
}

export async function authenticateUser(username: string, password: string) {
  const user = getUsers().find(u => u.username === username && u.passwordHash === password && u.isActive !== false);
  if (!user) return { success:false, message:'نام کاربری یا رمز عبور اشتباه است.' };

  const session: AuthSession = {
    user,
    token: 'offline-' + Date.now(),
    loginTime: new Date().toISOString()
  };
  saveCurrentSession(session);
  return { success:true, session };
}

export async function validateActiveSession() {
  return { valid:true };
}

export async function logoutCurrentUser() {
  saveCurrentSession(null);
}

export async function fetchServerUsers(): Promise<PharmacyUser[]> {
  return getUsers();
}

export async function registerServerUser(data: {username:string;password:string;fullName:string;role:UserRole;personnelCode?:string}) {
  const users=getUsers();
  const user: PharmacyUser={
    id:'user_'+Date.now(),
    username:data.username,
    passwordHash:data.password,
    fullName:data.fullName,
    role:data.role,
    personnelCode:data.personnelCode,
    createdAt:new Date().toISOString()
  };
  saveUsers([...users,user]);
  return {success:true,user};
}

export async function deleteServerUser(userId:string){
  saveUsers(getUsers().filter(u=>u.id!==userId));
  return {success:true};
}

export async function changeServerUserPassword(userId:string,newPassword:string){
  saveUsers(getUsers().map(u=>u.id===userId?{...u,passwordHash:newPassword}:u));
  return {success:true,message:'رمز عبور تغییر کرد'};
}

export async function toggleServerUserActive(userId:string,isActive:boolean){
  saveUsers(getUsers().map(u=>u.id===userId?{...u,isActive}:u));
  return {success:true};
}
