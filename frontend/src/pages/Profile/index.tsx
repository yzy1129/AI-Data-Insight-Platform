import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, App, Tabs, Avatar, Upload, Divider, Space, Modal } from 'antd';
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  CameraOutlined,
  LogoutOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../stores/authStore';
import { profileAPI } from '../../api';
import { useNavigate } from 'react-router-dom';

const { Text, Title } = Typography;

const Profile: React.FC = () => {
  const { user, logout, loadUser } = useAuthStore();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [passwordForm] = Form.useForm();
  const [emailForm] = Form.useForm();

  const handleAvatarUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      message.error('头像大小不能超过 10MB');
      return false;
    }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
      message.error('仅支持 JPG/PNG/GIF/WEBP 格式');
      return false;
    }

    setAvatarLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await profileAPI.uploadAvatar(formData);
      await loadUser();
      message.success('头像更新成功');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '上传失败');
    } finally {
      setAvatarLoading(false);
    }
    return false;
  };

  const handlePasswordChange = async (values: { old_password: string; new_password: string; confirm_password: string }) => {
    if (values.new_password !== values.confirm_password) {
      message.error('两次输入的密码不一致');
      return;
    }
    setPasswordLoading(true);
    try {
      await profileAPI.updatePassword(values.old_password, values.new_password);
      message.success('密码修改成功');
      passwordForm.resetFields();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '修改失败');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleEmailChange = async (values: { new_email: string; password: string }) => {
    setEmailLoading(true);
    try {
      await profileAPI.updateEmail(values.new_email, values.password);
      await loadUser();
      message.success('邮箱修改成功');
      emailForm.resetFields();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '修改失败');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleLogout = () => {
    modal.confirm({
      title: '确认退出',
      icon: <ExclamationCircleOutlined />,
      content: '确定要退出登录吗？',
      okText: '退出',
      cancelText: '取消',
      onOk: () => {
        logout();
        navigate('/login');
      },
    });
  };

  return (
    <div className="fade-in mesh-bg">
      <div style={{ marginBottom: 28 }}>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--text-muted)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          Profile
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            color: 'var(--text-bright)',
          }}
        >
          个人中心
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <Card
          className="glass-card fade-in fade-in-delay-1"
          style={{ width: 320, flexShrink: 0 }}
          styles={{ body: { textAlign: 'center', padding: '32px 24px' } }}
        >
          <Upload
            showUploadList={false}
            beforeUpload={handleAvatarUpload}
            accept="image/*"
            disabled={avatarLoading}
          >
            <div style={{ position: 'relative', display: 'inline-block', cursor: 'pointer' }}>
              <Avatar
                size={96}
                src={user?.avatar}
                icon={<UserOutlined />}
                style={{
                  background: user?.avatar
                    ? 'transparent'
                    : 'linear-gradient(135deg, var(--accent), var(--gold))',
                  fontSize: 36,
                  border: '3px solid var(--border)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--bg-elevated, #fff)',
                }}
              >
                <CameraOutlined style={{ fontSize: 12, color: '#fff' }} />
              </div>
            </div>
          </Upload>
          <div style={{ marginTop: 16 }}>
            <Title level={4} style={{ marginBottom: 4, color: 'var(--text-bright)' }}>
              {user?.username}
            </Title>
            <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>{user?.email}</Text>
          </div>
          <Divider />
          <div style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>用户ID</Text>
              <Text style={{ color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-mono)' }}>
                {user?.id}
              </Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>角色</Text>
              <Text style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {user?.is_admin ? '管理员' : '普通用户'}
              </Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>注册时间</Text>
              <Text style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
              </Text>
            </div>
          </div>
          <Divider />
          <Button
            danger
            icon={<LogoutOutlined />}
            block
            onClick={handleLogout}
            style={{ fontFamily: 'var(--font-body)', fontWeight: 500 }}
          >
            退出登录
          </Button>
        </Card>

        <div style={{ flex: 1, minWidth: 360 }}>
          <Card className="glass-card fade-in fade-in-delay-2">
            <Tabs
              items={[
                {
                  key: 'password',
                  label: '修改密码',
                  children: (
                    <Form
                      form={passwordForm}
                      layout="vertical"
                      onFinish={handlePasswordChange}
                      style={{ maxWidth: 400 }}
                    >
                      <Form.Item
                        label="原密码"
                        name="old_password"
                        rules={[{ required: true, message: '请输入原密码' }]}
                      >
                        <Input.Password
                          prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
                          placeholder="输入原密码"
                          size="large"
                        />
                      </Form.Item>
                      <Form.Item
                        label="新密码"
                        name="new_password"
                        rules={[{ required: true, min: 6, message: '密码至少6位' }]}
                      >
                        <Input.Password
                          prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
                          placeholder="输入新密码"
                          size="large"
                        />
                      </Form.Item>
                      <Form.Item
                        label="确认新密码"
                        name="confirm_password"
                        rules={[{ required: true, message: '请确认新密码' }]}
                      >
                        <Input.Password
                          prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
                          placeholder="再次输入新密码"
                          size="large"
                        />
                      </Form.Item>
                      <Form.Item>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={passwordLoading}
                          style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}
                        >
                          修改密码
                        </Button>
                      </Form.Item>
                    </Form>
                  ),
                },
                {
                  key: 'email',
                  label: '修改邮箱',
                  children: (
                    <Form
                      form={emailForm}
                      layout="vertical"
                      onFinish={handleEmailChange}
                      style={{ maxWidth: 400 }}
                    >
                      <div style={{ marginBottom: 16 }}>
                        <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                          当前邮箱：<Text strong style={{ color: 'var(--text-bright)' }}>{user?.email}</Text>
                        </Text>
                      </div>
                      <Form.Item
                        label="新邮箱"
                        name="new_email"
                        rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}
                      >
                        <Input
                          prefix={<MailOutlined style={{ color: 'var(--text-muted)' }} />}
                          placeholder="输入新邮箱"
                          size="large"
                        />
                      </Form.Item>
                      <Form.Item
                        label="确认密码"
                        name="password"
                        rules={[{ required: true, message: '请输入密码以确认修改' }]}
                      >
                        <Input.Password
                          prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
                          placeholder="输入当前密码"
                          size="large"
                        />
                      </Form.Item>
                      <Form.Item>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={emailLoading}
                          style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}
                        >
                          修改邮箱
                        </Button>
                      </Form.Item>
                    </Form>
                  ),
                },
                {
                  key: 'avatar',
                  label: '更换头像',
                  children: (
                    <div style={{ textAlign: 'center', padding: '24px 0' }}>
                      <Upload
                        showUploadList={false}
                        beforeUpload={handleAvatarUpload}
                        accept="image/*"
                        disabled={avatarLoading}
                      >
                        <div
                          style={{
                            width: 160,
                            height: 160,
                            borderRadius: '50%',
                            border: '2px dashed var(--border)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 16px',
                            cursor: 'pointer',
                            transition: 'border-color 0.2s',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'var(--accent)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--border)';
                          }}
                        >
                          {user?.avatar ? (
                            <Avatar size={120} src={user.avatar} icon={<UserOutlined />} />
                          ) : (
                            <>
                              <CameraOutlined style={{ fontSize: 32, color: 'var(--text-muted)', marginBottom: 8 }} />
                              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>点击上传头像</Text>
                            </>
                          )}
                        </div>
                      </Upload>
                      <Text style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        支持 JPG/PNG/GIF/WEBP 格式，大小不超过 10MB
                      </Text>
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;
