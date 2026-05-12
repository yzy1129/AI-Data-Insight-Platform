import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AdminLayout from './components/Layout/AdminLayout';
import LoginPage from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import UserManagement from './pages/UserManagement';
import AuditLogs from './pages/AuditLogs';
import DataManagement from './pages/DataManagement';
import ReportManagement from './pages/ReportManagement';
import SystemSettings from './pages/SystemSettings';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin } = useAuthStore();
  if (!isAuthenticated || !isAdmin) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const App: React.FC = () => {
  const { isDark } = useThemeStore();

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#D4A853',
          colorBgContainer: isDark ? '#1C1A1E' : '#ffffff',
          colorBgElevated: isDark ? '#1C1A1E' : '#ffffff',
          colorBorder: isDark ? '#2A2830' : '#e8e8e8',
          colorText: isDark ? '#E8E2DC' : '#1a1a1a',
          colorTextSecondary: isDark ? '#9C9590' : '#666666',
          borderRadius: 10,
          fontFamily: "'Outfit', 'PingFang SC', 'Microsoft YaHei', sans-serif",
        },
        components: {
          Layout: {
            siderBg: isDark ? '#141216' : '#f5f5f5',
            headerBg: isDark ? '#141216' : '#f5f5f5',
            bodyBg: isDark ? '#0D0B0E' : '#f0f0f0',
          },
          Menu: {
            darkItemBg: 'transparent',
            darkItemSelectedBg: 'rgba(212, 168, 83, 0.12)',
            darkItemHoverBg: 'rgba(255, 255, 255, 0.04)',
            itemBg: 'transparent',
            itemSelectedBg: 'rgba(212, 168, 83, 0.12)',
            itemHoverBg: 'rgba(0, 0, 0, 0.04)',
            itemColor: isDark ? undefined : '#1a1a1a',
            itemSelectedColor: '#D4A853',
          },
          Card: { colorBgContainer: isDark ? '#1C1A1E' : '#ffffff' },
          Table: { colorBgContainer: isDark ? '#1C1A1E' : '#ffffff', headerBg: isDark ? '#242226' : '#fafafa' },
          Modal: { contentBg: isDark ? '#1C1A1E' : '#ffffff', headerBg: isDark ? '#1C1A1E' : '#ffffff' },
          Input: { colorBgContainer: isDark ? '#242226' : '#ffffff' },
          Select: { colorBgContainer: isDark ? '#242226' : '#ffffff' },
        },
      }}
    >
      <AntdApp>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="datasets" element={<DataManagement />} />
            <Route path="reports" element={<ReportManagement />} />
            <Route path="audit-logs" element={<AuditLogs />} />
            <Route path="settings" element={<SystemSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
  );
};

export default App;
