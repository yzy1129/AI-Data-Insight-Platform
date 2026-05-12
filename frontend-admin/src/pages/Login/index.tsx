import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, App } from 'antd';
import { UserOutlined, LockOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

const { Text } = Typography;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { message } = App.useApp();

  const handleLogin = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('管理员登录成功');
      navigate('/dashboard');
    } catch (err: any) {
      message.error(err.message || err.response?.data?.detail || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-deep)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `
            radial-gradient(ellipse 800px 600px at 25% 35%, rgba(212, 168, 83, 0.08) 0%, transparent 60%),
            radial-gradient(ellipse 600px 700px at 75% 65%, rgba(232, 120, 90, 0.06) 0%, transparent 60%),
            radial-gradient(ellipse 400px 400px at 50% 50%, rgba(212, 168, 83, 0.03) 0%, transparent 60%)
          `,
          animation: 'meshMove 25s ease-in-out infinite',
        }}
      />

      <div style={{ position: 'absolute', top: '12%', right: '15%', width: 200, height: 200, border: '1px solid rgba(212, 168, 83, 0.08)', borderRadius: '50%', animation: 'float 8s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', bottom: '15%', left: '12%', width: 140, height: 140, border: '1px solid rgba(232, 120, 90, 0.06)', borderRadius: '50%', animation: 'float 10s ease-in-out infinite 2s' }} />

      <div className="fade-in" style={{ width: 420, position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: 40, animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both' }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, var(--accent), var(--gold))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 32px rgba(212, 168, 83, 0.3), 0 0 60px rgba(212, 168, 83, 0.1)' }}>
            <SafetyOutlined style={{ fontSize: 26, color: '#fff' }} />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--text-bright)', lineHeight: 1.2, marginBottom: 8 }}>
            Admin Console
          </div>
          <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Management &middot; Control &middot; Monitor
          </Text>
        </div>

        <Card className="glass-card" style={{ padding: '8px 0', animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.15s both' }} variant="borderless">
          <Form onFinish={handleLogin} style={{ padding: '8px 24px 0' }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.08em' }}>
                仅管理员账户可登录
              </Text>
            </div>
            <Form.Item name="username" rules={[{ required: true, message: '请输入管理员用户名' }]}>
              <Input prefix={<UserOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="管理员用户名" size="large" style={{ height: 46 }} />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="密码" size="large" style={{ height: 46 }} />
            </Form.Item>
            <Form.Item style={{ marginBottom: 16 }}>
              <Button type="primary" htmlType="submit" loading={loading} block size="large" style={{ height: 46, fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 15, letterSpacing: '0.04em' }}>
                管理员登录
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 32, animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both' }}>
          <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.08em' }}>
            AI Data Insight Platform &middot; Admin Panel &middot; 2026
          </Text>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
