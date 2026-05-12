import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Tabs, App, Modal } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, BarChartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { authAPI } from '../../api';

const { Text } = Typography;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('login');
  const [forgotVisible, setForgotVisible] = useState(false);
  const [resetStep, setResetStep] = useState(0);
  const [resetToken, setResetToken] = useState('');
  const navigate = useNavigate();
  const { login, register } = useAuthStore();
  const { message } = App.useApp();
  const [forgotForm] = Form.useForm();
  const [resetForm] = Form.useForm();

  const handleLogin = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('登录成功');
      navigate('/dashboard');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values: { username: string; email: string; password: string }) => {
    setLoading(true);
    try {
      await register(values.username, values.email, values.password);
      message.success('注册成功');
      navigate('/dashboard');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (values: { email: string }) => {
    try {
      const res = await authAPI.forgotPassword(values.email);
      if (res.data.reset_token) {
        setResetToken(res.data.reset_token);
        setResetStep(1);
      }
      message.success('如果该邮箱已注册，重置链接已发送');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '请求失败');
    }
  };

  const handleResetPassword = async (values: { token: string; new_password: string }) => {
    try {
      await authAPI.resetPassword(values.token || resetToken, values.new_password);
      message.success('密码重置成功，请登录');
      setForgotVisible(false);
      setResetStep(0);
      forgotForm.resetFields();
      resetForm.resetFields();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '重置失败');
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
            radial-gradient(ellipse 800px 600px at 25% 35%, rgba(232, 120, 90, 0.08) 0%, transparent 60%),
            radial-gradient(ellipse 600px 700px at 75% 65%, rgba(212, 168, 83, 0.06) 0%, transparent 60%),
            radial-gradient(ellipse 400px 400px at 50% 50%, rgba(232, 120, 90, 0.03) 0%, transparent 60%)
          `,
          animation: 'meshMove 25s ease-in-out infinite',
        }}
      />

      <div style={{ position: 'absolute', top: '12%', right: '15%', width: 200, height: 200, border: '1px solid rgba(232, 120, 90, 0.08)', borderRadius: '50%', animation: 'float 8s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', bottom: '15%', left: '12%', width: 140, height: 140, border: '1px solid rgba(212, 168, 83, 0.06)', borderRadius: '50%', animation: 'float 10s ease-in-out infinite 2s' }} />

      <div className="fade-in" style={{ width: 420, position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: 40, animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both' }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, var(--accent), var(--gold))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 32px rgba(232, 120, 90, 0.3), 0 0 60px rgba(232, 120, 90, 0.1)' }}>
            <BarChartOutlined style={{ fontSize: 26, color: '#fff' }} />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--text-bright)', lineHeight: 1.2, marginBottom: 8 }}>
            Insight Platform
          </div>
          <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Upload &middot; Analyze &middot; Discover
          </Text>
        </div>

        <Card className="glass-card warm-glow" style={{ padding: '8px 0', animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.15s both' }} variant="borderless">
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            centered
            items={[
              {
                key: 'login',
                label: '登录',
                children: (
                  <Form onFinish={handleLogin} style={{ padding: '8px 24px 0' }}>
                    <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                      <Input prefix={<UserOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="用户名" size="large" style={{ height: 46 }} />
                    </Form.Item>
                    <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
                      <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="密码" size="large" style={{ height: 46 }} />
                    </Form.Item>
                    <div style={{ textAlign: 'right', marginBottom: 12 }}>
                      <a onClick={() => setForgotVisible(true)} style={{ color: 'var(--accent)', fontSize: 13 }}>忘记密码？</a>
                    </div>
                    <Form.Item style={{ marginBottom: 16 }}>
                      <Button type="primary" htmlType="submit" loading={loading} block size="large" style={{ height: 46, fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 15, letterSpacing: '0.04em' }}>
                        登录
                      </Button>
                    </Form.Item>
                  </Form>
                ),
              },
              {
                key: 'register',
                label: '注册',
                children: (
                  <Form onFinish={handleRegister} style={{ padding: '8px 24px 0' }}>
                    <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                      <Input prefix={<UserOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="用户名" size="large" style={{ height: 46 }} />
                    </Form.Item>
                    <Form.Item name="email" rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}>
                      <Input prefix={<MailOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="邮箱" size="large" style={{ height: 46 }} />
                    </Form.Item>
                    <Form.Item name="password" rules={[{ required: true, min: 6, message: '密码至少6位' }]}>
                      <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="密码" size="large" style={{ height: 46 }} />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 16 }}>
                      <Button type="primary" htmlType="submit" loading={loading} block size="large" style={{ height: 46, fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 15, letterSpacing: '0.04em' }}>
                        注册
                      </Button>
                    </Form.Item>
                  </Form>
                ),
              },
            ]}
          />
        </Card>

        <div style={{ textAlign: 'center', marginTop: 32, animation: 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both' }}>
          <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.08em' }}>
            AI Data Insight Platform &middot; 2026
          </Text>
        </div>
      </div>

      <Modal
        title="重置密码"
        open={forgotVisible}
        onCancel={() => { setForgotVisible(false); setResetStep(0); forgotForm.resetFields(); resetForm.resetFields(); }}
        footer={null}
      >
        {resetStep === 0 ? (
          <Form form={forgotForm} onFinish={handleForgotPassword} layout="vertical">
            <Form.Item label="邮箱" name="email" rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}>
              <Input prefix={<MailOutlined />} placeholder="输入注册邮箱" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" block>发送重置令牌</Button>
            </Form.Item>
          </Form>
        ) : (
          <Form form={resetForm} onFinish={handleResetPassword} layout="vertical" initialValues={{ token: resetToken }}>
            <Form.Item label="重置令牌" name="token" rules={[{ required: true }]}>
              <Input placeholder="重置令牌" />
            </Form.Item>
            <Form.Item label="新密码" name="new_password" rules={[{ required: true, min: 6, message: '密码至少6位' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="输入新密码" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" block>重置密码</Button>
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
};

export default LoginPage;
