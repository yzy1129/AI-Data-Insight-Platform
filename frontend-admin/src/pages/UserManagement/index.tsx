import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Table, Tag, Switch, Spin, Empty, Button, Space, Modal, Input,
} from 'antd';
import {
  UserOutlined, SafetyOutlined, DeleteOutlined, SearchOutlined,
} from '@ant-design/icons';
import { adminAPI } from '../../api';
import type { AdminUser } from '../../types';

const { Text } = Typography;

const UserManagement: React.FC = () => {
  const { message, modal } = App.useApp();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.listUsers();
      setUsers(res.data);
    } catch {
      message.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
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

  const handleDelete = (user: AdminUser) => {
    modal.confirm({
      title: '确认删除',
      content: `确定要删除用户 "${user.username}" 吗？此操作不可恢复。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await adminAPI.deleteUser(user.id);
          setUsers((prev) => prev.filter((u) => u.id !== user.id));
          message.success('用户已删除');
        } catch {
          message.error('删除失败');
        }
      },
    });
  };

  const filteredUsers = users.filter(
    (u) =>
      u.username.toLowerCase().includes(searchText.toLowerCase()) ||
      u.email.toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{v}</span>,
    },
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
      title: '角色',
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
      title: '数据集',
      dataIndex: 'dataset_count',
      key: 'dataset_count',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '报告',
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
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: AdminUser) => (
        <Space>
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            disabled={record.is_admin}
            size="small"
          >
            删除
          </Button>
        </Space>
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
          Users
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
            <UserOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            用户管理
          </div>
        </div>
      </div>

      <Card className="glass-card">
        <div style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索用户名或邮箱..."
            prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ maxWidth: 320 }}
            allowClear
          />
        </div>
        <Table
          dataSource={filteredUsers}
          columns={columns}
          rowKey="id"
          size="small"
          scroll={{ x: true }}
          loading={loading}
          locale={{ emptyText: <Empty description="暂无用户" /> }}
        />
      </Card>
    </div>
  );
};

export default UserManagement;
