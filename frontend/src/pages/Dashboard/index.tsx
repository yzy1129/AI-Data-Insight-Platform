import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Typography, Tag, Table, Empty, Progress, Tooltip, Spin } from 'antd';
import {
  FileOutlined,
  BarChartOutlined,
  RiseOutlined,
  DatabaseOutlined,
  ArrowRightOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useDataStore } from '../../stores/dataStore';
import { useAuthStore } from '../../stores/authStore';
import { aiAPI, analysisAPI } from '../../api';
import type { Report, DataQualityResult } from '../../types';

const { Text } = Typography;

const Dashboard: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { user } = useAuthStore();
  const [reports, setReports] = useState<Report[]>([]);
  const [quality, setQuality] = useState<DataQualityResult | null>(null);
  const [qualityLoading, setQualityLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDatasets();
    aiAPI.listReports().then((res) => setReports(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (datasets.length > 0) {
      const latest = datasets[0];
      setQualityLoading(true);
      analysisAPI.getDataQuality(latest.id)
        .then((res) => setQuality(res.data))
        .catch(() => {})
        .finally(() => setQualityLoading(false));
    }
  }, [datasets]);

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
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {qualityLoading && (
          <Col span={24}>
            <Card className="glass-card" styles={{ body: { padding: '20px 24px', textAlign: 'center' } }}>
              <Spin />
            </Card>
          </Col>
        )}
        {quality && (
          <Col span={24}>
            <Card className="glass-card fade-in" styles={{ body: { padding: '20px 24px' } }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SafetyCertificateOutlined style={{ color: '#5BA88A', fontSize: 18 }} />
                  <Text style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>
                    数据质量评估
                  </Text>
                  <Tag style={{
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                  }}>
                    {datasets[0]?.name}
                  </Tag>
                </div>
              </div>
              <Row gutter={24} align="middle">
                <Col span={4} style={{ textAlign: 'center' }}>
                  <Progress
                    type="dashboard"
                    percent={quality.score}
                    size={100}
                    strokeColor={
                      quality.score >= 80 ? '#5BA88A' :
                      quality.score >= 60 ? '#D4A853' : '#E8785A'
                    }
                    trailColor="var(--bg-elevated)"
                    format={(p) => (
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 20, color: 'var(--text-bright)' }}>
                        {p}
                      </span>
                    )}
                  />
                  <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>综合评分</div>
                </Col>
                <Col span={5}>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 12, color: 'var(--text-muted)' }}>完整性</Text>
                      <Text style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{quality.completeness}%</Text>
                    </div>
                    <Progress percent={quality.completeness} showInfo={false} strokeColor="#5BA88A" trailColor="var(--bg-elevated)" size="small" />
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 12, color: 'var(--text-muted)' }}>唯一性</Text>
                      <Text style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{quality.uniqueness}%</Text>
                    </div>
                    <Progress percent={quality.uniqueness} showInfo={false} strokeColor="#D4A853" trailColor="var(--bg-elevated)" size="small" />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 12, color: 'var(--text-muted)' }}>一致性</Text>
                      <Text style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{quality.consistency}%</Text>
                    </div>
                    <Progress percent={quality.consistency} showInfo={false} strokeColor="#7B8EC8" trailColor="var(--bg-elevated)" size="small" />
                  </div>
                </Col>
                <Col span={15}>
                  <Row gutter={16}>
                    <Col span={6}>
                      <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>总行数</div>
                        <div style={{ fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-bright)' }}>
                          {quality.total_rows.toLocaleString()}
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>缺失值</div>
                        <div style={{ fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 600, color: quality.missing_cells > 0 ? '#E8785A' : '#5BA88A' }}>
                          {quality.missing_cells.toLocaleString()}
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>重复行</div>
                        <div style={{ fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 600, color: quality.duplicate_rows > 0 ? '#D4A853' : '#5BA88A' }}>
                          {quality.duplicate_rows.toLocaleString()}
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>异常值</div>
                        <div style={{ fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 600, color: quality.outlier_cells > 0 ? '#7B8EC8' : '#5BA88A' }}>
                          {quality.outlier_cells.toLocaleString()}
                        </div>
                      </div>
                    </Col>
                  </Row>
                  {Object.keys(quality.missing_details).length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <Text style={{ fontSize: 11, color: 'var(--text-muted)', width: '100%' }}>
                        <WarningOutlined style={{ marginRight: 4 }} /> 缺失值列:
                      </Text>
                      {Object.entries(quality.missing_details).slice(0, 8).map(([col, info]) => (
                        <Tooltip key={col} title={`${info.count} 个缺失 (${info.percentage}%)`}>
                          <Tag style={{
                            background: 'rgba(232, 120, 90, 0.08)',
                            color: 'var(--accent)',
                            border: '1px solid rgba(232, 120, 90, 0.15)',
                            fontFamily: 'var(--font-mono)',
                            fontSize: 10,
                          }}>
                            {col} ({info.percentage}%)
                          </Tag>
                        </Tooltip>
                      ))}
                    </div>
                  )}
                </Col>
              </Row>
            </Card>
          </Col>
        )}
      </Row>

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
