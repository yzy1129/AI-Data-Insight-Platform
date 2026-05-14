import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Select, Button, Typography, App, Row, Col,
  Table, Tag, Spin, Empty, Segmented,
} from 'antd';
import { HeatMapOutlined } from '@ant-design/icons';
import { useDataStore } from '../../stores/dataStore';
import { analysisAPI } from '../../api';
import EChart from '../../components/Charts/EChart';
import type { ColumnInfo, CorrelationResult } from '../../types';

const { Text } = Typography;

const CorrelationAnalysis: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [columns, setColumns] = useState<ColumnInfo | null>(null);
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [method, setMethod] = useState<string>('pearson');
  const [result, setResult] = useState<CorrelationResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setColumns(null);
    setResult(null);
    setSelectedCols([]);
    analysisAPI.getColumns(selectedId).then((res) => {
      setColumns(res.data);
      setSelectedCols(res.data.numeric);
    }).catch(() => {});
  }, [selectedId]);

  const handleAnalyze = useCallback(async () => {
    if (!selectedId || selectedCols.length < 2) {
      message.warning('请选择至少2个数值列');
      return;
    }
    setLoading(true);
    try {
      const res = await analysisAPI.getCorrelation({
        dataset_id: selectedId,
        method,
        columns: selectedCols,
      });
      setResult(res.data);
    } catch {
      message.error('分析失败');
    } finally {
      setLoading(false);
    }
  }, [selectedId, selectedCols, method]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const buildHeatmapOption = (): Record<string, any> => {
    if (!result) return {};
    const { columns: labels, matrix } = result;
    const heatData: [number, number, number][] = [];
    for (let i = 0; i < matrix.length; i++) {
      for (let j = 0; j < matrix[i].length; j++) {
        heatData.push([j, i, matrix[i][j]]);
      }
    }
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      backgroundColor: 'transparent',
      tooltip: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (params: any) => {
          const vals = params.value as number[];
          return `${labels[vals[1]]} × ${labels[vals[0]]}<br/>相关系数: ${vals[2]}`;
        },
        backgroundColor: isDark ? '#1C1A1E' : '#ffffff',
        borderColor: isDark ? '#2A2830' : '#e8e8e8',
        textStyle: { color: isDark ? '#E8E2DC' : '#1a1a1a', fontFamily: "'Outfit', sans-serif" },
      },
      grid: { top: 20, right: 20, bottom: 80, left: 80, containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: isDark ? '#2A2830' : '#e0e0e0' } },
        axisLabel: { color: isDark ? '#9C9590' : '#888', rotate: 45, fontFamily: "'Outfit', sans-serif" },
      },
      yAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: isDark ? '#2A2830' : '#e0e0e0' } },
        axisLabel: { color: isDark ? '#9C9590' : '#888', fontFamily: "'Outfit', sans-serif" },
      },
      visualMap: {
        min: -1,
        max: 1,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        inRange: {
          color: ['#5BA88A', '#3D2814', '#E8785A', '#D4A853'],
        },
        textStyle: { color: isDark ? '#9C9590' : '#888', fontFamily: "'Outfit', sans-serif" },
      },
      series: [{
        type: 'heatmap',
        data: heatData,
        label: {
          show: labels.length <= 12,
          fontSize: 10,
          color: isDark ? '#F5F0EB' : '#333',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter: (p: any) => (p.value as number[])[2].toFixed(2),
        },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } },
      }],
    };
  };

  const pairColumns = [
    {
      title: '列 A',
      dataIndex: 'col1',
      key: 'col1',
      render: (v: string) => <Tag color="orange">{v}</Tag>,
    },
    {
      title: '列 B',
      dataIndex: 'col2',
      key: 'col2',
      render: (v: string) => <Tag color="gold">{v}</Tag>,
    },
    {
      title: '相关系数',
      dataIndex: 'correlation',
      key: 'correlation',
      sorter: (a: any, b: any) => Math.abs(a.correlation) - Math.abs(b.correlation),
      render: (v: number) => {
        const abs = Math.abs(v);
        const color = abs > 0.7 ? '#E8785A' : abs > 0.4 ? '#D4A853' : '#5BA88A';
        return <Text style={{ color, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{v.toFixed(4)}</Text>;
      },
    },
    {
      title: '强度',
      key: 'strength',
      render: (_: any, record: any) => {
        const abs = Math.abs(record.correlation);
        if (abs > 0.7) return <Tag color="error">强</Tag>;
        if (abs > 0.4) return <Tag color="warning">中</Tag>;
        return <Tag color="success">弱</Tag>;
      },
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Text style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-bright)', fontFamily: 'var(--font-display)' }}>
          相关性分析
        </Text>
        <Text style={{ display: 'block', color: 'var(--text-muted)', marginTop: 4 }}>
          分析数值列之间的相关关系，发现数据中的关联模式
        </Text>
      </div>

      <Card
        style={{ marginBottom: 24, background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        styles={{ body: { padding: 24 } }}
      >
        <Row gutter={16} align="middle">
          <Col span={6}>
            <Text style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontSize: 12 }}>数据集</Text>
            <Select
              placeholder="选择数据集"
              style={{ width: '100%' }}
              value={selectedId}
              onChange={setSelectedId}
              options={datasets.map((d) => ({ label: d.name, value: d.id }))}
            />
          </Col>
          <Col span={6}>
            <Text style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontSize: 12 }}>分析方法</Text>
            <Segmented
              options={[
                { label: 'Pearson', value: 'pearson' },
                { label: 'Spearman', value: 'spearman' },
                { label: 'Kendall', value: 'kendall' },
              ]}
              value={method}
              onChange={(v) => setMethod(v as string)}
              style={{ width: '100%' }}
            />
          </Col>
          <Col span={8}>
            <Text style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontSize: 12 }}>
              分析列 ({selectedCols.length} 个)
            </Text>
            <Select
              mode="multiple"
              placeholder="选择数值列"
              style={{ width: '100%' }}
              value={selectedCols}
              onChange={setSelectedCols}
              options={columns?.numeric.map((c) => ({ label: c, value: c }))}
              maxTagCount={4}
            />
          </Col>
          <Col span={4}>
            <Button
              type="primary"
              icon={<HeatMapOutlined />}
              onClick={handleAnalyze}
              loading={loading}
              block
              style={{ marginTop: 20 }}
            >
              分析
            </Button>
          </Col>
        </Row>
      </Card>

      {loading && (
        <div style={{ textAlign: 'center', padding: 80 }}>
          <Spin size="large" />
        </div>
      )}

      {!loading && !result && (
        <Card style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <Empty description="选择数据集和列后开始分析" />
        </Card>
      )}

      {!loading && result && (
        <>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={8}>
              <Card style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} styles={{ body: { padding: 20 } }}>
                <Text style={{ color: 'var(--text-muted)', fontSize: 12 }}>分析方法</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-bright)', marginTop: 4, textTransform: 'uppercase' }}>
                  {result.method}
                </div>
              </Card>
            </Col>
            <Col span={8}>
              <Card style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} styles={{ body: { padding: 20 } }}>
                <Text style={{ color: 'var(--text-muted)', fontSize: 12 }}>分析列数</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#E8785A', marginTop: 4 }}>
                  {result.columns.length}
                </div>
              </Card>
            </Col>
            <Col span={8}>
              <Card style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} styles={{ body: { padding: 20 } }}>
                <Text style={{ color: 'var(--text-muted)', fontSize: 12 }}>最强相关</Text>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#D4A853', marginTop: 4 }}>
                  {result.top_pairs[0] ? `${result.top_pairs[0].correlation.toFixed(4)}` : '-'}
                </div>
                <Text style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                  {result.top_pairs[0] ? `${result.top_pairs[0].col1} × ${result.top_pairs[0].col2}` : ''}
                </Text>
              </Card>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={16}>
              <Card
                title="相关性热力图"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                styles={{ body: { padding: 16 } }}
              >
                <EChart option={buildHeatmapOption()} style={{ height: 480 }} />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                title="相关性排名 Top 20"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                styles={{ body: { padding: 0 } }}
              >
                <Table
                  dataSource={result.top_pairs}
                  columns={pairColumns}
                  rowKey={(_, i) => i!}
                  size="small"
                  pagination={false}
                  scroll={{ y: 420 }}
                />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default CorrelationAnalysis;
