import React, { useEffect, useState } from 'react';
import { Card, Table, Typography, Button, Tag, Popconfirm, App, Empty, Space } from 'antd';
import { DeleteOutlined, EyeOutlined, FileTextOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { aiAPI } from '../../api';
import type { Report } from '../../types';

const { Text } = Typography;

const Reports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { message } = App.useApp();

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await aiAPI.listReports();
      setReports(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await aiAPI.deleteReport(id);
      message.success('删除成功');
      fetchReports();
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '报告标题',
      dataIndex: 'title',
      key: 'title',
      render: (text: string) => (
        <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>
          {text}
        </Text>
      ),
    },
    {
      title: '类型',
      dataIndex: 'report_type',
      key: 'report_type',
      render: (t: string) => (
        <Tag style={{
          background: t === 'auto' ? 'var(--accent-soft)' : 'rgba(123, 142, 200, 0.12)',
          color: t === 'auto' ? 'var(--accent)' : '#7B8EC8',
          border: `1px solid ${t === 'auto' ? 'rgba(232, 120, 90, 0.2)' : 'rgba(123, 142, 200, 0.2)'}`,
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {t === 'auto' ? '自动生成' : '自定义'}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => {
        const colors: Record<string, { bg: string; color: string; border: string }> = {
          completed: { bg: 'rgba(91, 168, 138, 0.12)', color: '#5BA88A', border: 'rgba(91, 168, 138, 0.2)' },
          generating: { bg: 'rgba(232, 120, 90, 0.12)', color: 'var(--accent)', border: 'rgba(232, 120, 90, 0.2)' },
        };
        const c = colors[s] || { bg: 'var(--bg-elevated)', color: 'var(--text-muted)', border: 'var(--border)' };
        return (
          <Tag style={{
            background: c.bg,
            color: c.color,
            border: `1px solid ${c.border}`,
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
          }}>
            {s === 'completed' ? '已完成' : s === 'generating' ? '生成中' : s}
          </Tag>
        );
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (t: string) => (
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          {new Date(t).toLocaleString('zh-CN')}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: Report) => (
        <Space size={4}>
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/ai-report?id=${record.id}`)}
            style={{ color: 'var(--accent)', fontFamily: 'var(--font-body)', fontSize: 13 }}
          >
            查看
          </Button>
          <Popconfirm title="确认删除？" onConfirm={() => handleDelete(record.id)}>
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              style={{ fontFamily: 'var(--font-body)', fontSize: 13 }}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="fade-in mesh-bg">
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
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
                background: 'var(--accent-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent)',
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
              历史报告
            </div>
          </div>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/ai-report')}
          style={{ fontWeight: 600 }}
        >
          新建报告
        </Button>
      </div>

      <Card className="glass-card fade-in fade-in-delay-1">
        <Table
          dataSource={reports}
          columns={columns}
          rowKey="id"
          loading={loading}
          locale={{ emptyText: <Empty description="暂无报告" /> }}
        />
      </Card>
    </div>
  );
};

export default Reports;
