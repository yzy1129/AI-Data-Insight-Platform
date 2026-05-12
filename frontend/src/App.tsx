import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import MainLayout from './components/Layout/MainLayout';
import LoginPage from './pages/Login';
import Dashboard from './pages/Dashboard';
import DataUpload from './pages/DataUpload';
import DataAnalysis from './pages/DataAnalysis';
import AIReport from './pages/AIReport';
import Reports from './pages/Reports';
import DataCleaning from './pages/DataCleaning';
import MLAnalysis from './pages/MLAnalysis';
import DataCompare from './pages/DataCompare';
import SavedCharts from './pages/SavedCharts';
import PivotTable from './pages/PivotTable';
import Schedule from './pages/Schedule';
import Profile from './pages/Profile';
import CorrelationAnalysis from './pages/CorrelationAnalysis';
import Admin from './pages/Admin';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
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
          colorPrimary: '#E8785A',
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
            darkItemSelectedBg: 'rgba(232, 120, 90, 0.12)',
            darkItemHoverBg: 'rgba(255, 255, 255, 0.04)',
            itemBg: 'transparent',
            itemSelectedBg: 'rgba(232, 120, 90, 0.12)',
            itemHoverBg: 'rgba(0, 0, 0, 0.04)',
            itemColor: isDark ? undefined : '#1a1a1a',
            itemSelectedColor: '#E8785A',
          },
          Card: {
            colorBgContainer: isDark ? '#1C1A1E' : '#ffffff',
          },
          Table: {
            colorBgContainer: isDark ? '#1C1A1E' : '#ffffff',
            headerBg: isDark ? '#242226' : '#fafafa',
          },
          Modal: {
            contentBg: isDark ? '#1C1A1E' : '#ffffff',
            headerBg: isDark ? '#1C1A1E' : '#ffffff',
          },
          Input: {
            colorBgContainer: isDark ? '#242226' : '#ffffff',
          },
          Select: {
            colorBgContainer: isDark ? '#242226' : '#ffffff',
          },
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
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="upload" element={<DataUpload />} />
            <Route path="analysis" element={<DataAnalysis />} />
            <Route path="ai-report" element={<AIReport />} />
            <Route path="reports" element={<Reports />} />
            <Route path="cleaning" element={<DataCleaning />} />
            <Route path="ml" element={<MLAnalysis />} />
            <Route path="compare" element={<DataCompare />} />
            <Route path="saved-charts" element={<SavedCharts />} />
            <Route path="pivot" element={<PivotTable />} />
            <Route path="correlation" element={<CorrelationAnalysis />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="profile" element={<Profile />} />
            <Route path="admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
  );
};

export default App;
