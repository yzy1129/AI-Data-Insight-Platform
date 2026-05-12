import React, { useEffect, useState } from 'react';
import {
  Card, Select, Button, Typography, App, Row, Col, Statistic,
  Empty, Spin, Table, Tag, Space, Divider,
} from 'antd';
import { SwapOutlined, ColumnWidthOutlined } from '@ant-design/icons';
import { useDataStore } from '../../stores/dataStore';
import { dataAPI } from '../../api';
import type { CompareResult } from '../../types';

const { Text } = Typography;

const DataCompare: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [id1, setId1] = useState<number | null>(null);
  const [id2, setId2] = useState<number | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const handleCompare = async () => {
    if (!id1 || !id2) {
      message.warning('请选择两个数据集');
      return;
    }
    if (id1 === id2) {
      message.warning('请选择两个不同的数据集');
      return;
    }
    setLoading(true);
    try {
      const res = await dataAPI.compareDatasets(id1, id2);
      setResult(res.data);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '对比失败');
    } finally {
      setLoading(false);
    }
  };

  const statColumns = [
    {
      title: '列名',
      dataIndex: 'column',
      key: 'column',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>{t}</Text>,
    },
    {
      title: `${result?.dataset_1.name ?? '数据集1'} 均值`,
      dataIndex: 'ds1_mean',
      key: 'ds1_mean',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toFixed(4) ?? '-'}</span>,
    },
    {
      title: `${result?.dataset_2.name ?? '数据集2'} 均值`,
      dataIndex: 'ds2_mean',
      key: 'ds2_mean',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toFixed(4) ?? '-'}</span>,
    },
    {
      title: '均值差异',
      dataIndex: 'mean_diff',
      key: 'mean_diff',
      render: (v: number) => (
        <span className="data-mono" style={{ color: v > 0 ? '#5BA88A' : v < 0 ? '#E85D5D' : 'var(--text-secondary)', fontSize: 13 }}>
          {v > 0 ? '+' : ''}{v?.toFixed(4) ?? '-'}
        </span>
      ),
    },
    {
      title: '变化率',
      dataIndex: 'mean_diff_pct',
      key: 'mean_diff_pct',
      render: (v: number) => (
        <Tag style={{
          background: v > 0 ? 'rgba(91, 168, 138, 0.12)' : v < 0 ? 'rgba(232, 93, 93, 0.12)' : 'var(--bg-elevated)',
          color: v > 0 ? '#5BA88A' : v < 0 ? '#E85D5D' : 'var(--text-muted)',
          border: `1px solid ${v > 0 ? 'rgba(91, 168, 138, 0.2)' : v < 0 ? 'rgba(232, 93, 93, 0.2)' : 'var(--border)'}`,
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {v > 0 ? '+' : ''}{v?.toFixed(2) ?? '-'}%
        </Tag>
      ),
    },
  ];

  const statData = result?.stat_comparison.map((item) => ({
    key: item.column,
    column: item.column,
    ds1_mean: item.dataset_1.mean,
    ds2_mean: item.dataset_2.mean,
    mean_diff: item.mean_diff,
    mean_diff_pct: item.mean_diff_pct,
  })) || [];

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
          Data Compare
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            color: 'var(--text-bright)',
          }}
        >
          数据集对比
        </div>
      </div>

      <Card className="glass-card fade-in fade-in-delay-1" style={{ marginBottom: 24 }}>
        <Row gutter={16} align="middle">
          <Col xs={24} sm={9}>
            <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
              数据集 A
            </Text>
            <Select
              style={{ width: '100%' }}
              placeholder="选择第一个数据集"
              value={id1}
              onChange={setId1}
              options={datasets.map((d) => ({ label: `${d.name} (${d.file_type.toUpperCase()})`, value: d.id }))}
            />
          </Col>
          <Col xs={24} sm={6} style={{ textAlign: 'center', paddingTop: 24 }}>
            <SwapOutlined style={{ color: 'var(--accent)', fontSize: 24 }} />
          </Col>
          <Col xs={24} sm={9}>
            <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
              数据集 B
            </Text>
            <Select
              style={{ width: '100%' }}
              placeholder="选择第二个数据集"
              value={id2}
              onChange={setId2}
              options={datasets.map((d) => ({ label: `${d.name} (${d.file_type.toUpperCase()})`, value: d.id }))}
            />
          </Col>
        </Row>
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <Button type="primary" icon={<ColumnWidthOutlined />} onClick={handleCompare} loading={loading} size="large">
            开始对比
          </Button>
        </div>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : result ? (
        <>
          {/* Summary Cards */}
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} lg={12}>
              <Card className="glass-card hover-lift">
                <div style={{ textAlign: 'center' }}>
                  <Text style={{ color: 'var(--accent)', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 16, display: 'block', marginBottom: 12 }}>
                    {result.dataset_1.name}
                  </Text>
                  <Row gutter={16}>
                    <Col span={8}>
                      <Statistic
                        title="行数"
                        value={result.dataset_1.rows}
                        styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600 } }}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic
                        title="列数"
                        value={result.dataset_1.columns}
                        styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600 } }}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic
                        title="ID"
                        value={result.dataset_1.id}
                        styles={{ content: { color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' } }}
                      />
                    </Col>
                  </Row>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card className="glass-card hover-lift">
                <div style={{ textAlign: 'center' }}>
                  <Text style={{ color: '#7B8EC8', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 16, display: 'block', marginBottom: 12 }}>
                    {result.dataset_2.name}
                  </Text>
                  <Row gutter={16}>
                    <Col span={8}>
                      <Statistic
                        title="行数"
                        value={result.dataset_2.rows}
                        styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600 } }}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic
                        title="列数"
                        value={result.dataset_2.columns}
                        styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600 } }}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic
                        title="ID"
                        value={result.dataset_2.id}
                        styles={{ content: { color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' } }}
                      />
                    </Col>
                  </Row>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Column Overlap */}
          <Card
            className="glass-card"
            title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>列对比</span>}
            style={{ marginBottom: 24 }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  共同列 ({result.common_columns.length})
                </Text>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {result.common_columns.map((col) => (
                    <Tag
                      key={col}
                      style={{
                        background: 'rgba(91, 168, 138, 0.12)',
                        color: '#5BA88A',
                        border: '1px solid rgba(91, 168, 138, 0.2)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                      }}
                    >
                      {col}
                    </Tag>
                  ))}
                </div>
              </Col>
              <Col xs={24} md={8}>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  仅在 {result.dataset_1.name} ({result.only_in_dataset_1.length})
                </Text>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {result.only_in_dataset_1.map((col) => (
                    <Tag
                      key={col}
                      style={{
                        background: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        border: '1px solid rgba(232, 120, 90, 0.2)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                      }}
                    >
                      {col}
                    </Tag>
                  ))}
                  {result.only_in_dataset_1.length === 0 && (
                    <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>无</Text>
                  )}
                </div>
              </Col>
              <Col xs={24} md={8}>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  仅在 {result.dataset_2.name} ({result.only_in_dataset_2.length})
                </Text>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {result.only_in_dataset_2.map((col) => (
                    <Tag
                      key={col}
                      style={{
                        background: 'rgba(123, 142, 200, 0.12)',
                        color: '#7B8EC8',
                        border: '1px solid rgba(123, 142, 200, 0.2)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                      }}
                    >
                      {col}
                    </Tag>
                  ))}
                  {result.only_in_dataset_2.length === 0 && (
                    <Text style={{ color: 'var(--text-muted)', fontSize: 13 }}>无</Text>
                  )}
                </div>
              </Col>
            </Row>
          </Card>

          {/* Statistical Comparison */}
          {statData.length > 0 && (
            <Card
              className="glass-card"
              title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>统计对比</span>}
            >
              <Table
                dataSource={statData}
                columns={statColumns}
                size="small"
                scroll={{ x: true }}
                pagination={false}
              />
            </Card>
          )}
        </>
      ) : (
        <Card className="glass-card">
          <Empty description="选择两个数据集并点击对比" />
        </Card>
      )}
    </div>
  );
};

export default DataCompare;
