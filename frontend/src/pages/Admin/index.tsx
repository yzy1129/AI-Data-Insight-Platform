import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Row, Col, Statistic, Table, Tag, Button,
  Space, Spin, Empty, Switch,
} from 'antd';
import {
  UserOutlined, SafetyOutlined, DatabaseOutlined,
  FileTextOutlined, TableOutlined, CloudServerOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../stores/authStore';
import { adminAPI } from '../../api';
import type { AuditLogEntry } from '../../types';

const { Text } = Typography;

interface AdminStats {
  total_users: number;
  active_users: number;
  total_datasets: number;
  total_reports: number;
  total_rows: number;
  total_file_size: number;
}

interface AdminUser {
  id: number;
  username: string;
  email: string;
  is_admin: boolean;
  is_active: boolean;
  dataset_count: number;
  report_count: number;
}

const Admin: React.FC = () => {
  const { user } = useAuthStore();
  const { message } = App.useApp();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [logsOffset, setLogsOffset] = useState(0);
  const [logsTotal, setLogsTotal] = useState(0);
  const logsPageSize = 20;

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, logsRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.listUsers(),
        adminAPI.getAuditLogs(logsPageSize, 0),
      ]);
      setStats(dashRes.data);
      setUsers(usersRes.data);
      setLogs(logsRes.data.logs || logsRes.data);
      setLogsTotal(logsRes.data.total || logsRes.data.length || 0);
    } catch {
      message.error('获取管理数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleActive = async (userId: number) => {
    try {
      await adminAPI.toggleUserActive(userId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: !u.is_active } : u))
      );
      message.success('状态已更新');
    } catch {
      message.error('操作失败');
    }
  };

  const fetchLogs = async (offset: number) => {
    try {
      const res = await adminAPI.getAuditLogs(logsPageSize, offset);
      setLogs(res.data.logs || res.data);
      setLogsOffset(offset);
      setLogsTotal(res.data.total || res.data.length || 0);
    } catch {
    }
  };

  if (!user?.is_admin) {
    return (
      <div className="fade-in mesh-bg">
        <Card className="glass-card">
          <Empty description="无权限访问，仅管理员可用" />
        </Card>
      </div>
    );
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const statCards = stats
    ? [
        { title: '总用户数', value: stats.total_users, icon: <UserOutlined />, accent: 'var(--accent)' },
        { title: '活跃用户', value: stats.active_users, icon: <SafetyOutlined />, accent: '#5BA88A' },
        { title: '数据集总数', value: stats.total_datasets, icon: <DatabaseOutlined />, accent: 'var(--gold)' },
        { title: '报告总数', value: stats.total_reports, icon: <FileTextOutlined />, accent: '#7B8EC8' },
        { title: '总数据行', value: stats.total_rows, icon: <TableOutlined />, accent: '#C47D5A' },
        { title: '文件总大小', value: formatFileSize(stats.total_file_size), icon: <CloudServerOutlined />, accent: '#B8964A' },
      ]
    : [];

  const userColumns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>{t}</Text>,
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      render: (t: string) => <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>{t}</span>,
    },
    {
      title: '管理员',
      dataIndex: 'is_admin',
      key: 'is_admin',
      render: (v: boolean) => v ? (
        <Tag style={{
          background: 'rgba(212, 168, 83, 0.12)',
          color: '#D4A853',
          border: '1px solid rgba(212, 168, 83, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          管理员
        </Tag>
      ) : (
        <Tag style={{
          background: 'var(--bg-elevated)',
          color: 'var(--text-muted)',
          border: '1px solid var(--border)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          普通用户
        </Tag>
      ),
    },
    {
      title: '数据集数',
      dataIndex: 'dataset_count',
      key: 'dataset_count',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '报告数',
      dataIndex: 'report_count',
      key: 'report_count',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '状态',
      key: 'status',
      render: (_: any, record: AdminUser) => (
        <Switch
          checked={record.is_active}
          onChange={() => handleToggleActive(record.id)}
          checkedChildren="启用"
          unCheckedChildren="禁用"
        />
      ),
    },
  ];

  const logColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{v}</span>,
    },
    {
      title: '用户ID',
      dataIndex: 'user_id',
      key: 'user_id',
      width: 80,
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      render: (t: string) => (
        <Tag style={{
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          border: '1px solid rgba(232, 120, 90, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {t}
        </Tag>
      ),
    },
    {
      title: '资源类型',
      dataIndex: 'resource_type',
      key: 'resource_type',
      render: (t: string | null) => (
        <span style={{ color: t ? 'var(--text-secondary)' : 'var(--text-muted)', fontSize: 13 }}>
          {t || '-'}
        </span>
      ),
    },
    {
      title: '详情',
      dataIndex: 'detail',
      key: 'detail',
      ellipsis: true,
      render: (t: string | null) => (
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{t || '-'}</span>
      ),
    },
    {
      title: 'IP',
      dataIndex: 'ip_address',
      key: 'ip_address',
      render: (t: string | null) => (
        <span className="data-mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{t || '-'}</span>
      ),
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (t: string) => (
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          {new Date(t).toLocaleString('zh-CN')}
        </span>
      ),
    },
  ];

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
          Admin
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
            <SafetyOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            管理后台
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="stagger-children">
            <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
              {statCards.map((card, i) => (
                <Col xs={12} sm={8} lg={4} key={i}>
                  <Card className="glass-card stat-card hover-lift" styles={{ body: { padding: '16px 20px' } }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Statistic
                        title={card.title}
                        value={card.value}
                        styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 22 } }}
                      />
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          background: `${card.accent}15`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: card.accent,
                          fontSize: 16,
                        }}
                      >
                        {card.icon}
                      </div>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>

          {/* User Management */}
          <Card
            className="glass-card"
            title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>用户管理</span>}
            style={{ marginBottom: 24 }}
          >
            <Table
              dataSource={users}
              columns={userColumns}
              rowKey="id"
              size="small"
              scroll={{ x: true }}
              locale={{ emptyText: <Empty description="暂无用户" /> }}
            />
          </Card>

          {/* Audit Logs */}
          <Card
            className="glass-card"
            title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>审计日志</span>}
          >
            <Table
              dataSource={logs}
              columns={logColumns}
              rowKey="id"
              size="small"
              scroll={{ x: true }}
              pagination={{
                current: Math.floor(logsOffset / logsPageSize) + 1,
                pageSize: logsPageSize,
                total: logsTotal,
                onChange: (page) => fetchLogs((page - 1) * logsPageSize),
                showSizeChanger: false,
              }}
              locale={{ emptyText: <Empty description="暂无日志" /> }}
            />
          </Card>
        </>
      )}
    </div>
  );
};

export default Admin;
