import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Typography, Switch } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyOutlined,
  FileTextOutlined,
  DatabaseOutlined,
  SettingOutlined,
  AuditOutlined,
  SunOutlined,
  MoonOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useThemeStore } from '../../stores/themeStore';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const AdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '系统概览' },
    { key: '/users', icon: <UserOutlined />, label: '用户管理' },
    { key: '/datasets', icon: <DatabaseOutlined />, label: '数据集管理' },
    { key: '/reports', icon: <FileTextOutlined />, label: '报告管理' },
    { key: '/audit-logs', icon: <AuditOutlined />, label: '审计日志' },
    { key: '/settings', icon: <SettingOutlined />, label: '系统设置' },
  ];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '管理员信息',
      onClick: () => navigate('/settings'),
    },
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={248}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          borderRight: '1px solid var(--border)',
          background: 'var(--bg-base)',
        }}
      >
        <div
          style={{
            height: 72,
            display: 'flex',
            alignItems: 'center',
            padding: collapsed ? '0 16px' : '0 24px',
            borderBottom: '1px solid var(--border)',
            transition: 'padding 0.2s',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, var(--accent), var(--gold))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 16px rgba(212, 168, 83, 0.3)',
            }}
          >
            <SafetyOutlined style={{ fontSize: 18, color: '#fff' }} />
          </div>
          {!collapsed && (
            <div style={{ marginLeft: 14, overflow: 'hidden' }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 17,
                  color: 'var(--text-bright)',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                }}
              >
                Admin Panel
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'var(--text-muted)',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  marginTop: 2,
                }}
              >
                Management Console
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '12px 0' }}>
          {!collapsed && (
            <div
              style={{
                padding: '4px 24px 8px',
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--text-muted)',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              管理导航
            </div>
          )}
          <Menu
            theme={isDark ? 'dark' : 'light'}
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            style={{ borderRight: 0 }}
          />
        </div>

        {!collapsed && (
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '16px 24px',
              borderTop: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <SunOutlined style={{ fontSize: 12, color: 'var(--text-muted)' }} />
              <Switch
                size="small"
                checked={isDark}
                onChange={toggleTheme}
                style={{ background: isDark ? 'var(--accent)' : '#ccc' }}
              />
              <MoonOutlined style={{ fontSize: 12, color: 'var(--text-muted)' }} />
            </div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
                textAlign: 'center',
              }}
            >
              Admin v1.0 &middot; Super User
            </div>
          </div>
        )}
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 248, transition: 'margin-left 0.25s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <Header
          style={{
            background: 'var(--bg-base)',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border)',
            position: 'sticky',
            top: 0,
            zIndex: 10,
            height: 56,
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            onClick={() => setCollapsed(!collapsed)}
            style={{
              cursor: 'pointer',
              fontSize: 16,
              color: 'var(--text-muted)',
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 8,
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--hover-bg)';
              e.currentTarget.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {collapsed && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <SunOutlined style={{ fontSize: 12, color: 'var(--text-muted)' }} />
                <Switch
                  size="small"
                  checked={isDark}
                  onChange={toggleTheme}
                  style={{ background: isDark ? 'var(--accent)' : '#ccc' }}
                />
                <MoonOutlined style={{ fontSize: 12, color: 'var(--text-muted)' }} />
              </div>
            )}
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '6px 12px',
                  borderRadius: 10,
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--hover-bg)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <Avatar
                  src={user?.avatar}
                  style={{
                    background: user?.avatar
                      ? 'transparent'
                      : 'linear-gradient(135deg, var(--accent), var(--gold))',
                    width: 32,
                    height: 32,
                    fontSize: 13,
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                  }}
                >
                  {user?.username?.[0]?.toUpperCase()}
                </Avatar>
                <Text
                  style={{
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  {user?.username}
                </Text>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            padding: 28,
            minHeight: 'calc(100vh - 56px)',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
