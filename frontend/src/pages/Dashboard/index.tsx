import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Typography, Tag, Table, Empty } from 'antd';
import {
  FileOutlined,
  BarChartOutlined,
  RiseOutlined,
  DatabaseOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useDataStore } from '../../stores/dataStore';
import { useAuthStore } from '../../stores/authStore';
import { aiAPI } from '../../api';
import type { Report } from '../../types';

const { Text } = Typography;

const Dashboard: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { user } = useAuthStore();
  const [reports, setReports] = useState<Report[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDatasets();
    aiAPI.listReports().then((res) => setReports(res.data)).catch(() => {});
  }, []);

  const totalRows = datasets.reduce((sum, d) => sum + d.row_count, 0);
  const totalCols = datasets.reduce((sum, d) => sum + d.column_count, 0);
  const completedReports = reports.filter((r) => r.status === 'completed').length;

  const statCards = [
    {
      title: '数据集总数',
      value: datasets.length,
      icon: <DatabaseOutlined />,
      accent: 'var(--accent)',
    },
    {
      title: '数据总行数',
      value: totalRows,
      icon: <FileOutlined />,
      accent: 'var(--gold)',
    },
    {
      title: '分析报告',
      value: completedReports,
      icon: <BarChartOutlined />,
      accent: '#5BA88A',
    },
    {
      title: '数据列总数',
      value: totalCols,
      icon: <RiseOutlined />,
      accent: '#7B8EC8',
    },
  ];

  const recentColumns = [
    {
      title: '数据集名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => (
        <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>
          {text}
        </Text>
      ),
    },
    {
      title: '类型',
      dataIndex: 'file_type',
      key: 'file_type',
      render: (t: string) => (
        <Tag
          style={{
            background: 'var(--accent-soft)',
            color: 'var(--accent)',
            border: '1px solid rgba(232, 120, 90, 0.2)',
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          {t.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: '行数',
      dataIndex: 'row_count',
      key: 'row_count',
      render: (v: number) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {v.toLocaleString()}
        </span>
      ),
    },
    {
      title: '列数',
      dataIndex: 'column_count',
      key: 'column_count',
      render: (v: number) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {v}
        </span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => (
        <Tag
          style={{
            background: s === 'ready' ? 'rgba(91, 168, 138, 0.12)' : 'rgba(232, 120, 90, 0.12)',
            color: s === 'ready' ? '#5BA88A' : 'var(--accent)',
            border: `1px solid ${s === 'ready' ? 'rgba(91, 168, 138, 0.2)' : 'rgba(232, 120, 90, 0.2)'}`,
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
          }}
        >
          {s === 'ready' ? '就绪' : '处理中'}
        </Tag>
      ),
    },
    {
      title: '上传时间',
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
      {/* Page Header */}
      <div style={{ marginBottom: 32 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 11,
            color: 'var(--text-muted)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          Dashboard
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            color: 'var(--text-bright)',
            lineHeight: 1.2,
          }}
        >
          欢迎回来，{user?.username}
        </div>
        <Text
          style={{
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            marginTop: 4,
            display: 'inline-block',
          }}
        >
          这是你的数据洞察工作台
        </Text>
      </div>

      {/* Stat Cards */}
      <div className="stagger-children">
        <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
          {statCards.map((card, i) => (
            <Col xs={24} sm={12} lg={6} key={i}>
              <Card
                className="glass-card stat-card hover-lift"
                styles={{ body: { padding: '20px 24px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Statistic
                    title={card.title}
                    value={card.value}
                    styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 28 } }}
                  />
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: `${card.accent}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: card.accent,
                      fontSize: 18,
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

      {/* Main Content */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            className="glass-card fade-in fade-in-delay-3"
            title={
              <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>
                最近数据集
              </span>
            }
          >
            {datasets.length > 0 ? (
              <Table
                dataSource={datasets.slice(0, 5)}
                columns={recentColumns}
                rowKey="id"
                pagination={false}
                size="small"
                onRow={(record) => ({
                  onClick: () => navigate(`/analysis?dataset=${record.id}`),
                  style: { cursor: 'pointer', transition: 'background 0.15s' },
                })}
              />
            ) : (
              <Empty
                description={
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
                    暂无数据集，去上传吧
                  </span>
                }
              >
                <button
                  onClick={() => navigate('/upload')}
                  style={{
                    background: 'var(--accent)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 28px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                    fontSize: 14,
                    boxShadow: '0 4px 16px rgba(232, 120, 90, 0.3)',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(232, 120, 90, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(232, 120, 90, 0.3)';
                  }}
                >
                  上传数据
                </button>
              </Empty>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            className="glass-card fade-in fade-in-delay-4"
            title={
              <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>
                最近报告
              </span>
            }
          >
            {reports.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {reports.slice(0, 5).map((report, i) => (
                  <div
                    key={report.id}
                    onClick={() => navigate(`/ai-report?id=${report.id}`)}
                    className="hover-lift"
                    style={{
                      padding: '14px 16px',
                      cursor: 'pointer',
                      background: 'var(--bg-elevated)',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-warm)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                    }}
                  >
                    <div>
                      <Text
                        strong
                        style={{
                          color: 'var(--text-primary)',
                          display: 'block',
                          fontFamily: 'var(--font-body)',
                          fontWeight: 600,
                          fontSize: 13,
                          marginBottom: 4,
                        }}
                      >
                        {report.title}
                      </Text>
                      <Text
                        style={{
                          color: 'var(--text-muted)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: 11,
                        }}
                      >
                        {new Date(report.created_at!).toLocaleString('zh-CN')}
                      </Text>
                    </div>
                    <ArrowRightOutlined style={{ color: 'var(--text-muted)', fontSize: 12 }} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                description={
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
                    暂无报告
                  </span>
                }
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
