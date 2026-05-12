import React, { useEffect, useState, useCallback } from 'react';
import { Card, Row, Col, Select, Typography, Spin, Empty, Statistic, Table, Tag, Tabs, Space, Button, Input, App } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { useDataStore } from '../../stores/dataStore';
import { analysisAPI, chartsAPI } from '../../api';
import EChart, { buildChartOption } from '../../components/Charts/EChart';
import type { Dataset, StatsData, ColumnInfo } from '../../types';

const { Text } = Typography;

const DataAnalysis: React.FC = () => {
  const [searchParams] = useSearchParams();
  const datasetId = searchParams.get('dataset');
  const { datasets, fetchDatasets } = useDataStore();

  const [selectedId, setSelectedId] = useState<number | null>(datasetId ? Number(datasetId) : null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [autoCharts, setAutoCharts] = useState<any[]>([]);
  const [columns, setColumns] = useState<ColumnInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [chartType, setChartType] = useState('line');
  const [xCol, setXCol] = useState<string | undefined>();
  const [yCol, setYCol] = useState<string | undefined>();
  const [customChart, setCustomChart] = useState<any>(null);
  const [customLoading, setCustomLoading] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const { message } = App.useApp();

  useEffect(() => {
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (datasetId) setSelectedId(Number(datasetId));
  }, [datasetId]);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    Promise.all([
      analysisAPI.getStats(selectedId),
      analysisAPI.getAutoCharts(selectedId),
      analysisAPI.getColumns(selectedId),
    ])
      .then(([statsRes, chartsRes, colsRes]) => {
        setStats(statsRes.data);
        setAutoCharts(chartsRes.data.charts);
        setColumns(colsRes.data);
        if (colsRes.data.numeric.length > 0) {
          setYCol(colsRes.data.numeric[0]);
        }
        if (colsRes.data.all.length > 0) {
          setXCol(colsRes.data.all[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedId]);

  const handleCustomChart = useCallback(async () => {
    if (!selectedId || !chartType) return;
    setCustomLoading(true);
    try {
      const res = await analysisAPI.getChartData({
        dataset_id: selectedId,
        chart_type: chartType,
        x_column: xCol,
        y_column: yCol,
      });
      setCustomChart(res.data);
    } catch {
    } finally {
      setCustomLoading(false);
    }
  }, [selectedId, chartType, xCol, yCol]);

  const currentDataset = datasets.find((d) => d.id === selectedId);

  const statsColumns = [
    {
      title: '列名',
      dataIndex: 'name',
      key: 'name',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>{t}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'dtype',
      key: 'dtype',
      render: (t: string) => (
        <Tag style={{
          background: 'rgba(123, 142, 200, 0.12)',
          color: '#7B8EC8',
          border: '1px solid rgba(123, 142, 200, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {t}
        </Tag>
      ),
    },
    { title: '非空数', dataIndex: 'count', key: 'count', render: (v: number) => <span className="data-mono" style={{ fontSize: 13 }}>{v}</span> },
    { title: '空值数', dataIndex: 'null_count', key: 'null_count', render: (v: number) => <span className="data-mono" style={{ fontSize: 13 }}>{v}</span> },
    { title: '唯一值', dataIndex: 'unique_count', key: 'unique_count', render: (v: number) => <span className="data-mono" style={{ fontSize: 13 }}>{v}</span> },
    {
      title: '均值',
      dataIndex: 'mean',
      key: 'mean',
      render: (v: number | null) => <span className="data-mono" style={{ fontSize: 13, color: v != null ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{v != null ? v.toFixed(2) : '-'}</span>,
    },
    {
      title: '标准差',
      dataIndex: 'std',
      key: 'std',
      render: (v: number | null) => <span className="data-mono" style={{ fontSize: 13, color: v != null ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{v != null ? v.toFixed(2) : '-'}</span>,
    },
    {
      title: '最小值',
      dataIndex: 'min',
      key: 'min',
      render: (v: any) => <span className="data-mono" style={{ fontSize: 13, color: v != null ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{v != null ? String(v) : '-'}</span>,
    },
    {
      title: '最大值',
      dataIndex: 'max',
      key: 'max',
      render: (v: any) => <span className="data-mono" style={{ fontSize: 13, color: v != null ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{v != null ? String(v) : '-'}</span>,
    },
  ];

  const statsData = stats
    ? Object.entries(stats.stats.columns).map(([name, info]: [string, any]) => ({
        key: name,
        name,
        ...info,
      }))
    : [];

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
            Analysis
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            可视化分析
          </div>
        </div>
        <Select
          style={{ width: 300 }}
          placeholder="选择数据集"
          value={selectedId}
          onChange={setSelectedId}
          options={datasets.map((d) => ({ label: `${d.name} (${d.file_type.toUpperCase()})`, value: d.id }))}
        />
      </div>

      {!selectedId ? (
        <Card className="glass-card">
          <Empty description="请先选择一个数据集" />
        </Card>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : (
        <Tabs
          defaultActiveKey="auto"
          items={[
            {
              key: 'auto',
              label: '自动分析',
              children: (
                <>
                  {currentDataset && (
                    <div className="stagger-children">
                      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                        {[
                          { title: '总行数', value: currentDataset.row_count, accent: 'var(--accent)' },
                          { title: '总列数', value: currentDataset.column_count, accent: 'var(--gold)' },
                          { title: '数值列', value: columns?.numeric.length || 0, accent: '#7B8EC8' },
                          { title: '分类列', value: columns?.categorical.length || 0, accent: '#5BA88A' },
                        ].map((item, i) => (
                          <Col xs={12} sm={6} key={i}>
                            <Card className="glass-card stat-card hover-lift" styles={{ body: { padding: '16px 20px' } }}>
                              <Statistic
                                title={item.title}
                                value={item.value}
                                styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 24 } }}
                              />
                            </Card>
                          </Col>
                        ))}
                      </Row>
                    </div>
                  )}

                  {stats?.anomalies && stats.anomalies.length > 0 && (
                    <Card
                      className="glass-card"
                      title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>异常值检测</span>}
                      style={{ marginBottom: 24 }}
                    >
                      <Row gutter={[16, 16]}>
                        {stats.anomalies.map((a, i) => (
                          <Col xs={24} sm={12} lg={8} key={i}>
                            <Card size="small" className="glass-card" styles={{ body: { padding: '16px 20px' } }}>
                              <Statistic
                                title={a.column}
                                value={a.outlier_count}
                                suffix="个异常值"
                                styles={{ content: { color: '#E85D5D', fontFamily: 'var(--font-mono)', fontWeight: 600 } }}
                              />
                              <Text style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
                                占比 {a.percentage}%，范围 [{a.lower_bound.toFixed(2)}, {a.upper_bound.toFixed(2)}]
                              </Text>
                            </Card>
                          </Col>
                        ))}
                      </Row>
                    </Card>
                  )}

                  {autoCharts.length > 0 ? (
                    <Row gutter={[16, 16]}>
                      {autoCharts.map((chart, i) => (
                        <Col xs={24} lg={12} key={i}>
                          <Card className="glass-card hover-lift" styles={{ body: { padding: '16px' } }}>
                            <EChart
                              option={buildChartOption(chart.type, chart.data, chart.title)}
                              style={{ height: 350 }}
                            />
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  ) : (
                    <Card className="glass-card">
                      <Empty description="暂无自动图表" />
                    </Card>
                  )}
                </>
              ),
            },
            {
              key: 'custom',
              label: '自定义图表',
              children: (
                <Card className="glass-card">
                  <Space style={{ marginBottom: 20 }} wrap size={12}>
                    <Select
                      style={{ width: 150 }}
                      value={chartType}
                      onChange={setChartType}
                      options={[
                        { label: '折线图', value: 'line' },
                        { label: '柱状图', value: 'bar' },
                        { label: '饼图', value: 'pie' },
                        { label: '散点图', value: 'scatter' },
                        { label: '热力图', value: 'heatmap' },
                        { label: '箱线图', value: 'boxplot' },
                        { label: '直方图', value: 'histogram' },
                      ]}
                    />
                    {chartType !== 'heatmap' && (
                      <>
                        <Select
                          style={{ width: 180 }}
                          placeholder="X 轴"
                          value={xCol}
                          onChange={setXCol}
                          allowClear
                          options={columns?.all.map((c) => ({ label: c, value: c }))}
                        />
                        {chartType !== 'pie' && (
                          <Select
                            style={{ width: 180 }}
                            placeholder="Y 轴"
                            value={yCol}
                            onChange={setYCol}
                            allowClear
                            options={columns?.numeric.map((c) => ({ label: c, value: c }))}
                          />
                        )}
                      </>
                    )}
                    <Button type="primary" onClick={handleCustomChart} loading={customLoading}>
                      生成图表
                    </Button>
                  </Space>

                  {customChart ? (
                    <>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                        <Input
                          placeholder="图表标题（可选）"
                          value={saveTitle}
                          onChange={(e) => setSaveTitle(e.target.value)}
                          style={{ width: 300 }}
                        />
                        <Button
                          icon={<SaveOutlined />}
                          onClick={async () => {
                            if (!selectedId) return;
                            try {
                              await chartsAPI.saveChart({
                                title: saveTitle || `${chartType} Chart`,
                                chart_type: customChart.chart_type,
                                chart_config: customChart.data,
                                dataset_id: selectedId,
                              });
                              message.success('图表已保存');
                              setSaveTitle('');
                            } catch {
                              message.error('保存失败');
                            }
                          }}
                        >
                          保存图表
                        </Button>
                      </div>
                      <EChart
                        option={buildChartOption(customChart.chart_type, customChart.data)}
                        style={{ height: 400 }}
                      />
                    </>
                  ) : (
                    <Empty description="配置参数后点击生成" />
                  )}
                </Card>
              ),
            },
            {
              key: 'stats',
              label: '统计详情',
              children: (
                <Card className="glass-card">
                  <Table
                    dataSource={statsData}
                    columns={statsColumns}
                    scroll={{ x: true }}
                    size="small"
                    pagination={false}
                  />
                </Card>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};

export default DataAnalysis;
