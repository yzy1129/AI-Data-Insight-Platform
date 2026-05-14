import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntdApp, theme, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import MainLayout from './components/Layout/MainLayout';
import LoginPage from './pages/Login';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';
import ErrorBoundary from './components/ErrorBoundary';
import NotFound from './pages/NotFound';

const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const DataUpload = React.lazy(() => import('./pages/DataUpload'));
const DataAnalysis = React.lazy(() => import('./pages/DataAnalysis'));
const AIReport = React.lazy(() => import('./pages/AIReport'));
const Reports = React.lazy(() => import('./pages/Reports'));
const DataCleaning = React.lazy(() => import('./pages/DataCleaning'));
const MLAnalysis = React.lazy(() => import('./pages/MLAnalysis'));
const DataCompare = React.lazy(() => import('./pages/DataCompare'));
const SavedCharts = React.lazy(() => import('./pages/SavedCharts'));
const PivotTable = React.lazy(() => import('./pages/PivotTable'));
const Schedule = React.lazy(() => import('./pages/Schedule'));
const Profile = React.lazy(() => import('./pages/Profile'));
const CorrelationAnalysis = React.lazy(() => import('./pages/CorrelationAnalysis'));
const Admin = React.lazy(() => import('./pages/Admin'));
const DataVersions = React.lazy(() => import('./pages/DataVersions'));
const DataExport = React.lazy(() => import('./pages/DataExport'));

const PageLoader: React.FC = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
    <Spin size="large" />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const App: React.FC = () => {
  const { isDark } = useThemeStore();

  return (
    <ErrorBoundary>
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
            <Route path="dashboard" element={<Suspense fallback={<PageLoader />}><Dashboard /></Suspense>} />
            <Route path="upload" element={<Suspense fallback={<PageLoader />}><DataUpload /></Suspense>} />
            <Route path="analysis" element={<Suspense fallback={<PageLoader />}><DataAnalysis /></Suspense>} />
            <Route path="ai-report" element={<Suspense fallback={<PageLoader />}><AIReport /></Suspense>} />
            <Route path="reports" element={<Suspense fallback={<PageLoader />}><Reports /></Suspense>} />
            <Route path="cleaning" element={<Suspense fallback={<PageLoader />}><DataCleaning /></Suspense>} />
            <Route path="ml" element={<Suspense fallback={<PageLoader />}><MLAnalysis /></Suspense>} />
            <Route path="compare" element={<Suspense fallback={<PageLoader />}><DataCompare /></Suspense>} />
            <Route path="saved-charts" element={<Suspense fallback={<PageLoader />}><SavedCharts /></Suspense>} />
            <Route path="pivot" element={<Suspense fallback={<PageLoader />}><PivotTable /></Suspense>} />
            <Route path="correlation" element={<Suspense fallback={<PageLoader />}><CorrelationAnalysis /></Suspense>} />
            <Route path="schedule" element={<Suspense fallback={<PageLoader />}><Schedule /></Suspense>} />
            <Route path="profile" element={<Suspense fallback={<PageLoader />}><Profile /></Suspense>} />
            <Route path="admin" element={<Suspense fallback={<PageLoader />}><Admin /></Suspense>} />
            <Route path="datasets/:id/versions" element={<Suspense fallback={<PageLoader />}><DataVersions /></Suspense>} />
            <Route path="datasets/:id/export" element={<Suspense fallback={<PageLoader />}><DataExport /></Suspense>} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
    </ErrorBoundary>
  );
};

export default App;
