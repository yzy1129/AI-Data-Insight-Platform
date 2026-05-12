import { create } from 'zustand';

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
}

const applyTheme = (isDark: boolean) => {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
};

const initialDark = localStorage.getItem('admin_theme') !== 'light';
applyTheme(initialDark);

export const useThemeStore = create<ThemeState>((set) => ({
  isDark: initialDark,
  toggleTheme: () =>
    set((state) => {
      const newDark = !state.isDark;
      localStorage.setItem('admin_theme', newDark ? 'dark' : 'light');
      applyTheme(newDark);
      return { isDark: newDark };
    }),
}));
