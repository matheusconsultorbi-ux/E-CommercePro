import { User, UserRole, UsageLog } from '../types';

// Storage Keys - UPDATED FOR NEW PROJECT INSTANCE
const STORAGE_USERS = 'new_auth_users_v1';
const STORAGE_USAGE = 'new_auth_usage_v1';
const STORAGE_CURRENT_USER = 'new_auth_current_user_v1';

// Initial Mock Data
const DEFAULT_USERS: User[] = [
  { username: 'Matheus', password: '123', role: 'admin', approved: true },
  { username: 'test_free', password: '123', role: 'free', approved: true },
  { username: 'test_Pro', password: '123', role: 'pro', approved: true }
];

const LIMITS = {
    calculator: 30, // 30 credits per month
    ad_generator: 15 // 15 credits per month
};

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000; // 30 Days (Monthly)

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
      return { success: false, error: 'E-mail ou senha inválidos.' };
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
      return { success: false, error: 'Este e-mail já está cadastrado.' };
    }

    const newUser: User = {
      username,
      password,
      role: 'free', // Default role
      approved: true // AUTO APPROVED
    };

    auth.setUsers([...users, newUser]);
    return { success: true };
  },

  requestPasswordReset: (username: string): { success: boolean; error?: string } => {
    const users = auth.getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

    if (!user) {
        return { success: false, error: 'E-mail não encontrado.' };
    }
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
  checkLimit: (user: User, feature: 'calculator' | 'ad_generator', cost: number = 1): { allowed: boolean; message?: string } => {
    if (user.role === 'admin' || user.role === 'pro') return { allowed: true };

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    const now = Date.now();
    
    // Filter logs for this user/feature within the period (30 days)
    const recentLogs = usageLogs.filter(log => 
        log.username === user.username && 
        log.feature === feature &&
        (now - log.timestamp < PERIOD_MS)
    );
    
    // Sum used credits (using 'cost' field, default to 1 if missing in old logs)
    const usedCredits = recentLogs.reduce((sum, log) => sum + (log.cost || 1), 0);
    const limit = LIMITS[feature];

    if (usedCredits + cost > limit) {
         // Calculate reset date based on the oldest log in the window
         // For a sliding window, capacity returns as old logs expire.
         // For simplicity in UX, we can say "Renova em X dias" based on the oldest log expiring.
         const oldestLog = recentLogs.sort((a,b) => a.timestamp - b.timestamp)[0];
         const resetTime = oldestLog ? oldestLog.timestamp + PERIOD_MS : now + PERIOD_MS;
         const daysRemaining = Math.ceil((resetTime - now) / (24 * 60 * 60 * 1000));
         
         return { allowed: false, message: `Limite mensal atingido. Créditos insuficientes (${cost}). Renova em ${daysRemaining} dias.` };
    }

    return { allowed: true };
  },

  getUsageStatus: (user: User, feature: 'calculator' | 'ad_generator'): { remaining: number; total: number; nextReset: Date | null } => {
    if (user.role === 'admin' || user.role === 'pro') {
        return { remaining: 999, total: 999, nextReset: null };
    }

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    const now = Date.now();
    
    const recentLogs = usageLogs.filter(log => 
        log.username === user.username && 
        log.feature === feature &&
        (now - log.timestamp < PERIOD_MS)
    );
    
    const usedCredits = recentLogs.reduce((sum, log) => sum + (log.cost || 1), 0);
    const limit = LIMITS[feature];
    
    let nextReset: Date | null = null;
    if (recentLogs.length > 0) {
        // Find the oldest log to know when the first credit comes back
        const oldestLog = recentLogs.sort((a,b) => a.timestamp - b.timestamp)[0];
        nextReset = new Date(oldestLog.timestamp + PERIOD_MS);
    }

    return {
        remaining: Math.max(0, limit - usedCredits),
        total: limit,
        nextReset: nextReset
    };
  },

  logUsage: (user: User, feature: 'calculator' | 'ad_generator', cost: number = 1) => {
    if (user.role === 'admin' || user.role === 'pro') return; 

    const usageLogs: UsageLog[] = JSON.parse(localStorage.getItem(STORAGE_USAGE) || '[]');
    usageLogs.push({
      username: user.username,
      feature,
      timestamp: Date.now(),
      cost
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