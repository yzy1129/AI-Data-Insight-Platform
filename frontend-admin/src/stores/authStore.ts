import { create } from 'zustand';
import type { User } from '../types';
import { authAPI } from '../api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('admin_user') || 'null'),
  token: localStorage.getItem('admin_token'),
  isAuthenticated: !!localStorage.getItem('admin_token'),
  isAdmin: JSON.parse(localStorage.getItem('admin_user') || '{}')?.is_admin || false,

  login: async (username, password) => {
    const res = await authAPI.login({ username, password });
    const { access_token, user } = res.data;
    if (!user.is_admin) {
      throw new Error('该账户不是管理员，无法登录管理后台');
    }
    localStorage.setItem('admin_token', access_token);
    localStorage.setItem('admin_user', JSON.stringify(user));
    set({ user, token: access_token, isAuthenticated: true, isAdmin: true });
  },

  logout: () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    set({ user: null, token: null, isAuthenticated: false, isAdmin: false });
  },

  loadUser: async () => {
    try {
      const res = await authAPI.getMe();
      const user = res.data;
      if (!user.is_admin) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        set({ user: null, token: null, isAuthenticated: false, isAdmin: false });
        return;
      }
      localStorage.setItem('admin_user', JSON.stringify(user));
      set({ user, isAuthenticated: true, isAdmin: true });
    } catch {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      set({ user: null, token: null, isAuthenticated: false, isAdmin: false });
    }
  },
}));
