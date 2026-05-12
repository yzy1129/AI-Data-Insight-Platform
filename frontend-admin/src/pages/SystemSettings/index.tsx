import React from 'react';
import { Card, Typography, App, Descriptions, Tag, Divider, Button } from 'antd';
import {
  SettingOutlined, UserOutlined, MailOutlined, SafetyOutlined, LogoutOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../stores/authStore';
import { useNavigate } from 'react-router-dom';

const { Text, Title } = Typography;

const SystemSettings: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { modal } = App.useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    modal.confirm({
      title: '确认退出',
      content: '确定要退出管理后台吗？',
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
          Settings
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'rgba(212, 168, 83, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#D4A853',
            }}
          >
            <SettingOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            系统设置
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <Card
          className="glass-card fade-in fade-in-delay-1"
          style={{ width: 360, flexShrink: 0 }}
          styles={{ body: { padding: '32px 24px' } }}
        >
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--accent), var(--gold))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: 32,
                color: '#fff',
                boxShadow: '0 8px 32px rgba(212, 168, 83, 0.3)',
              }}
            >
              <SafetyOutlined />
            </div>
            <Title level={4} style={{ marginBottom: 4, color: 'var(--text-bright)' }}>
              {user?.username}
            </Title>
            <Tag style={{
              background: 'rgba(212, 168, 83, 0.12)',
              color: '#D4A853',
              border: '1px solid rgba(212, 168, 83, 0.2)',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
            }}>
              超级管理员
            </Tag>
          </div>
          <Divider />
          <div style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>用户ID</Text>
              <Text style={{ color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-mono)' }}>
                {user?.id}
              </Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>邮箱</Text>
              <Text style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {user?.email}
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
            退出管理后台
          </Button>
        </Card>

        <div style={{ flex: 1, minWidth: 360 }}>
          <Card className="glass-card fade-in fade-in-delay-2">
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ color: 'var(--text-bright)', fontSize: 16, fontFamily: 'var(--font-display)' }}>
                管理后台说明
              </Text>
            </div>
            <Descriptions column={1} size="small" labelStyle={{ color: 'var(--text-muted)', width: 140 }}>
              <Descriptions.Item label="平台名称">AI 数据洞察平台</Descriptions.Item>
              <Descriptions.Item label="版本">v1.0</Descriptions.Item>
              <Descriptions.Item label="后端地址">http://localhost:8001</Descriptions.Item>
              <Descriptions.Item label="用户端地址">http://localhost:3000</Descriptions.Item>
              <Descriptions.Item label="管理端地址">http://localhost:3001</Descriptions.Item>
            </Descriptions>
            <Divider />
            <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.8 }}>
              <p>本管理后台提供以下功能：</p>
              <ul style={{ paddingLeft: 20, margin: '8px 0' }}>
                <li>系统概览 - 查看平台整体数据统计</li>
                <li>用户管理 - 查看、启用/禁用、删除用户</li>
                <li>数据集管理 - 查看所有用户上传的数据集</li>
                <li>报告管理 - 查看所有生成的分析报告</li>
                <li>审计日志 - 查看平台操作日志记录</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;
