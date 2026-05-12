import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Table, Tag, Empty, Button,
} from 'antd';
import {
  FileTextOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { adminAPI } from '../../api';
import type { Report } from '../../types';

const { Text } = Typography;

const ReportManagement: React.FC = () => {
  const { message } = App.useApp();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  const fetchReports = async (off: number) => {
    setLoading(true);
    try {
      const res = await adminAPI.listAllReports(pageSize, off);
      setReports(res.data.reports || res.data);
      setOffset(off);
      setTotal(res.data.total || res.data.length || 0);
    } catch {
      message.error('获取报告列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports(0);
  }, []);

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{v}</span>,
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)' }}>{t}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'report_type',
      key: 'report_type',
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
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (t: string) => (
        <Tag color={t === 'completed' ? 'success' : t === 'generating' ? 'processing' : 'default'}>
          {t === 'completed' ? '已完成' : t === 'generating' ? '生成中' : t}
        </Tag>
      ),
    },
    {
      title: '数据集ID',
      dataIndex: 'dataset_id',
      key: 'dataset_id',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '所有者',
      dataIndex: 'owner_name',
      key: 'owner_name',
      render: (t: string) => <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{t || '-'}</span>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (t: string) => (
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          {t ? new Date(t).toLocaleString('zh-CN') : '-'}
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
          Reports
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
            <FileTextOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            报告管理
          </div>
          <Button icon={<ReloadOutlined />} onClick={() => fetchReports(0)} style={{ marginLeft: 'auto' }}>
            刷新
          </Button>
        </div>
      </div>

      <Card className="glass-card">
        <Table
          dataSource={reports}
          columns={columns}
          rowKey="id"
          size="small"
          scroll={{ x: true }}
          loading={loading}
          pagination={{
            current: Math.floor(offset / pageSize) + 1,
            pageSize,
            total,
            onChange: (page) => fetchReports((page - 1) * pageSize),
            showSizeChanger: false,
          }}
          locale={{ emptyText: <Empty description="暂无报告" /> }}
        />
      </Card>
    </div>
  );
};

export default ReportManagement;
