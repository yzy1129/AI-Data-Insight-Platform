import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Table, Tag, Empty, Input,
} from 'antd';
import {
  AuditOutlined, SearchOutlined,
} from '@ant-design/icons';
import { adminAPI } from '../../api';
import type { AuditLogEntry } from '../../types';

const AuditLogs: React.FC = () => {
  const { message } = App.useApp();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [logsOffset, setLogsOffset] = useState(0);
  const [logsTotal, setLogsTotal] = useState(0);
  const [searchText, setSearchText] = useState('');
  const logsPageSize = 30;

  const fetchLogs = async (offset: number) => {
    setLoading(true);
    try {
      const res = await adminAPI.getAuditLogs(logsPageSize, offset);
      setLogs(res.data.logs || res.data);
      setLogsOffset(offset);
      setLogsTotal(res.data.total || res.data.length || 0);
    } catch {
      message.error('获取审计日志失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(0);
  }, []);

  const filteredLogs = logs.filter(
    (l) =>
      l.action?.toLowerCase().includes(searchText.toLowerCase()) ||
      l.detail?.toLowerCase().includes(searchText.toLowerCase()) ||
      String(l.user_id).includes(searchText)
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
          border: '1px solid rgba(212, 168, 83, 0.2)',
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
          Audit Logs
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
            <AuditOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            审计日志
          </div>
        </div>
      </div>

      <Card className="glass-card">
        <div style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索操作类型、详情或用户ID..."
            prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ maxWidth: 360 }}
            allowClear
          />
        </div>
        <Table
          dataSource={filteredLogs}
          columns={columns}
          rowKey="id"
          size="small"
          scroll={{ x: true }}
          loading={loading}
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
    </div>
  );
};

export default AuditLogs;
