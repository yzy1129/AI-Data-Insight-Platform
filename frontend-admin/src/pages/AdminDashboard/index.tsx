import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Row, Col, Statistic, Spin,
} from 'antd';
import {
  UserOutlined, SafetyOutlined, DatabaseOutlined,
  FileTextOutlined, TableOutlined, CloudServerOutlined,
} from '@ant-design/icons';
import { adminAPI } from '../../api';
import type { AdminStats } from '../../types';

const AdminDashboard: React.FC = () => {
  const { message } = App.useApp();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    adminAPI.getDashboard()
      .then((res) => {
        const raw = res.data;
        setStats(raw.stats || raw);
      })
      .catch(() => message.error('获取系统概览失败'))
      .finally(() => setLoading(false));
  }, []);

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
          Dashboard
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
            系统概览
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : (
        <div className="stagger-children">
          <Row gutter={[16, 16]}>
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
      )}
    </div>
  );
};

export default AdminDashboard;
