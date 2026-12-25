import { create } from 'zustand';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  accessToken: string;
  refreshToken: string;
  user: AuthUser | null;
  theme: 'light' | 'dark';
  setSession: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  setUser: (user: AuthUser) => void;
  clearSession: () => void;
  toggleTheme: () => void;
}

const storedTheme = (localStorage.getItem('theme') as 'light' | 'dark' | null) ?? 'light';
if (storedTheme === 'dark') {
  document.documentElement.classList.add('dark');
}

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('authUser');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: localStorage.getItem('accessToken') ?? '',
  refreshToken: localStorage.getItem('refreshToken') ?? '',
  user: loadStoredUser(),
  theme: storedTheme,
  setSession: (user, accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('authUser', JSON.stringify(user));
    set({ user, accessToken, refreshToken });
  },
  setUser: (user) => {
    localStorage.setItem('authUser', JSON.stringify(user));
    set({ user });
  },
  clearSession: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('authUser');
    set({ user: null, accessToken: '', refreshToken: '' });
  },
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),
}));
