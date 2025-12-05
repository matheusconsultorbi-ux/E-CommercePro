import { User, UserRole, UsageLog } from '../types';

const STORAGE_USERS = 'auth_users_v1';
const STORAGE_USAGE = 'auth_usage_v1';
const STORAGE_CURRENT_USER = 'auth_current_user_v1';

// Initial Mock Data
const DEFAULT_USERS: User[] = [
  { username: 'Matheus', password: '123', role: 'admin', approved: true },
  { username: 'test_free', password: '123', role: 'free', approved: true },
  { username: 'test_Pro', password: '123', role: 'pro', approved: true }
];

export const auth = {
  // Initialize storage if empty
  init: () => {
    if (!localStorage.getItem(STORAGE_USERS)) {
      localStorage.setItem(STORAGE_USERS, JSON.stringify(DEFAULT_USERS));
    }
    if (!localStorage.getItem(STORAGE_USAGE)) {
      localStorage.setItem(STORAGE_USAGE, JSON.stringify([]));
    }
  },

  getUsers: (): User[] => {
    const users = localStorage.getItem(STORAGE_USERS);
    return users ? JSON.parse(users) : DEFAULT_USERS;
  },

  setUsers: (users: User[]) => {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  },

  login: (username: string, password: string): { success: boolean; user?: User; error?: string } => {
    const users = auth.getUsers();
    // Case insensitive username match
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    
    if (!user) {
      return { success: false, error: 'Usuário ou senha inválidos.' };
    }
    
    if (!user.approved) {
      return { success: false, error: 'Sua conta aguarda aprovação do administrador.' };
    }

    localStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(user));
    return { success: true, user };
  },

  register: (username: string, password: string): { success: boolean; error?: string } => {
    const users = auth.getUsers();
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, error: 'Usuário já existe.' };
    }

    const newUser: User = {
      username,
      password,
      role: 'free', // Default role
      approved: false // Requires admin approval
    };

    auth.setUsers([...users, newUser]);
    return { success: true };
  },

  logout: () => {
    localStorage.removeItem(STORAGE_CURRENT_USER);
  },

  getCurrentUser: (): User | null => {
    const stored = localStorage.getItem(STORAGE_CURRENT_USER);
    return stored ? JSON.parse(stored) : null;
  },

  // Usage Limits Logic
  checkLimit: (user: User, feature: 'calculator' | 'ad_generator'): { allowed: boolean; message?: string } => {
    if (user.role === 'admin' || user.role === 'pro') return { allowed: true };

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    const userLogs = usageLogs.filter(log => log.username === user.username && log.feature === feature);
    
    const now = Date.now();
    
    if (feature === 'calculator') {
      // Limit: 1x per day
      const lastUse = userLogs.length > 0 ? userLogs[userLogs.length - 1].timestamp : 0;
      
      const lastDate = new Date(lastUse).toDateString();
      const todayDate = new Date(now).toDateString();

      if (lastDate === todayDate) {
        return { allowed: false, message: 'Limite diário atingido para conta Free (1x/dia).' };
      }
    } else if (feature === 'ad_generator') {
      // Limit: 1x per week
      const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
      const lastUse = userLogs.length > 0 ? userLogs[userLogs.length - 1].timestamp : 0;
      
      if (now - lastUse < oneWeekMs) {
         const daysRemaining = Math.ceil((oneWeekMs - (now - lastUse)) / (24 * 60 * 60 * 1000));
         return { allowed: false, message: `Limite semanal atingido. Tente novamente em ${daysRemaining} dias.` };
      }
    }

    return { allowed: true };
  },

  getUsageStatus: (user: User, feature: 'calculator' | 'ad_generator'): { remaining: number; total: number; nextReset: Date | null } => {
    if (user.role === 'admin' || user.role === 'pro') {
        return { remaining: 999, total: 999, nextReset: null };
    }

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    const userLogs = usageLogs.filter(log => log.username === user.username && log.feature === feature);
    const now = Date.now();
    
    if (feature === 'calculator') {
        // Total 1 per day
        const lastUse = userLogs.length > 0 ? userLogs[userLogs.length - 1].timestamp : 0;
        const lastDate = new Date(lastUse).toDateString();
        const todayDate = new Date(now).toDateString();
        
        const usedToday = lastDate === todayDate;
        
        // Next reset is tomorrow 00:00
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        return {
            remaining: usedToday ? 0 : 1,
            total: 1,
            nextReset: usedToday ? tomorrow : null // If available, no need to show reset time immediately
        };
    } else {
        // Total 1 per week
        const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
        const lastUse = userLogs.length > 0 ? userLogs[userLogs.length - 1].timestamp : 0;
        const timeSinceLast = now - lastUse;
        
        const usedThisWeek = timeSinceLast < oneWeekMs;
        
        const resetDate = new Date(lastUse + oneWeekMs);

        return {
            remaining: usedThisWeek ? 0 : 1,
            total: 1,
            nextReset: usedThisWeek ? resetDate : null
        };
    }
  },

  logUsage: (user: User, feature: 'calculator' | 'ad_generator') => {
    if (user.role === 'admin' || user.role === 'pro') return; // Don't log unlimited users to save space

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    usageLogs.push({
      username: user.username,
      feature,
      timestamp: Date.now()
    });
    localStorage.setItem(STORAGE_USAGE, JSON.stringify(usageLogs));
  },

  // Admin Functions
  getPendingUsers: (): User[] => {
    const users = auth.getUsers();
    return users.filter(u => !u.approved);
  },

  approveUser: (username: string) => {
    const users = auth.getUsers();
    const updated = users.map(u => u.username === username ? { ...u, approved: true } : u);
    auth.setUsers(updated);
  },

  rejectUser: (username: string) => {
    const users = auth.getUsers();
    const updated = users.filter(u => u.username !== username);
    auth.setUsers(updated);
  }
};