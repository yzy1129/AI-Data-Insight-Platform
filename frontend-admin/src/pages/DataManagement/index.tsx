import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Table, Tag, Empty, Spin, Button,
} from 'antd';
import {
  DatabaseOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { adminAPI } from '../../api';
import type { Dataset } from '../../types';

const { Text } = Typography;

const DataManagement: React.FC = () => {
  const { message } = App.useApp();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  const fetchDatasets = async (off: number) => {
    setLoading(true);
    try {
      const res = await adminAPI.listAllDatasets(pageSize, off);
      setDatasets(res.data.datasets || res.data);
      setOffset(off);
      setTotal(res.data.total || res.data.length || 0);
    } catch {
      message.error('获取数据集列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets(0);
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{v}</span>,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)' }}>{t}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'file_type',
      key: 'file_type',
      render: (t: string) => (
        <Tag style={{
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          border: '1px solid rgba(212, 168, 83, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {t?.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: '行数',
      dataIndex: 'row_count',
      key: 'row_count',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toLocaleString()}</span>,
    },
    {
      title: '列数',
      dataIndex: 'column_count',
      key: 'column_count',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>,
    },
    {
      title: '大小',
      dataIndex: 'file_size',
      key: 'file_size',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{formatFileSize(v)}</span>,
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
          Datasets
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
            <DatabaseOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            数据集管理
          </div>
          <Button icon={<ReloadOutlined />} onClick={() => fetchDatasets(0)} style={{ marginLeft: 'auto' }}>
            刷新
          </Button>
        </div>
      </div>

      <Card className="glass-card">
        <Table
          dataSource={datasets}
          columns={columns}
          rowKey="id"
          size="small"
          scroll={{ x: true }}
          loading={loading}
          pagination={{
            current: Math.floor(offset / pageSize) + 1,
            pageSize,
            total,
            onChange: (page) => fetchDatasets((page - 1) * pageSize),
            showSizeChanger: false,
          }}
          locale={{ emptyText: <Empty description="暂无数据集" /> }}
        />
      </Card>
    </div>
  );
};

export default DataManagement;
