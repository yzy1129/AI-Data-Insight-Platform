import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Select, Button, Tabs, Typography, App, Space, Row, Col,
  Statistic, Slider, Empty, Spin, Table, Tag,
} from 'antd';
import {
  ExperimentOutlined, DotChartOutlined, LineChartOutlined,
  BarChartOutlined, FundOutlined,
} from '@ant-design/icons';
import * as echarts from 'echarts';
import { useDataStore } from '../../stores/dataStore';
import { mlAPI } from '../../api';
import EChart, { getChartColors } from '../../components/Charts/EChart';
import type { ColumnInfo } from '../../types';

const { Text } = Typography;

const WARM_COLORS = ['#E8785A', '#D4A853', '#5BA88A', '#7B8EC8', '#C47D5A', '#B8964A', '#4A9B7A', '#6B7EB8', '#E89878', '#D4B868'];

const MLAnalysis: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mlColumns, setMlColumns] = useState<ColumnInfo | null>(null);
  const [loading, setLoading] = useState(false);

  // KMeans
  const [kFeatures, setKFeatures] = useState<string[]>([]);
  const [nClusters, setNClusters] = useState(3);
  const [kmeansResult, setKmeansResult] = useState<any>(null);
  const [kmeansLoading, setKmeansLoading] = useState(false);

  // Regression
  const [regFeatures, setRegFeatures] = useState<string[]>([]);
  const [regTarget, setRegTarget] = useState<string | undefined>();
  const [regModel, setRegModel] = useState('linear');
  const [regResult, setRegResult] = useState<any>(null);
  const [regLoading, setRegLoading] = useState(false);

  // Classification
  const [clfFeatures, setClfFeatures] = useState<string[]>([]);
  const [clfTarget, setClfTarget] = useState<string | undefined>();
  const [clfResult, setClfResult] = useState<any>(null);
  const [clfLoading, setClfLoading] = useState(false);

  // PCA
  const [pcaFeatures, setPcaFeatures] = useState<string[]>([]);
  const [nComponents, setNComponents] = useState(2);
  const [pcaResult, setPcaResult] = useState<any>(null);
  const [pcaLoading, setPcaLoading] = useState(false);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const loadColumns = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const res = await mlAPI.getColumns(id);
      setMlColumns(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadColumns(selectedId);
      setKmeansResult(null);
      setRegResult(null);
      setClfResult(null);
      setPcaResult(null);
    }
  }, [selectedId, loadColumns]);

  const handleKMeans = async () => {
    if (!selectedId || kFeatures.length < 2) {
      message.warning('请选择至少2个特征');
      return;
    }
    setKmeansLoading(true);
    try {
      const res = await mlAPI.clustering({
        dataset_id: selectedId,
        features: kFeatures,
        n_clusters: nClusters,
      });
      setKmeansResult(res.data);
      message.success('聚类完成');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '聚类失败');
    } finally {
      setKmeansLoading(false);
    }
  };

  const handleRegression = async () => {
    if (!selectedId || regFeatures.length === 0 || !regTarget) {
      message.warning('请选择特征和目标变量');
      return;
    }
    setRegLoading(true);
    try {
      const res = await mlAPI.regression({
        dataset_id: selectedId,
        feature_cols: regFeatures,
        target_col: regTarget,
        model_type: regModel,
      });
      setRegResult(res.data);
      message.success('回归分析完成');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '回归分析失败');
    } finally {
      setRegLoading(false);
    }
  };

  const handleClassification = async () => {
    if (!selectedId || clfFeatures.length === 0 || !clfTarget) {
      message.warning('请选择特征和目标变量');
      return;
    }
    setClfLoading(true);
    try {
      const res = await mlAPI.classification({
        dataset_id: selectedId,
        feature_cols: clfFeatures,
        target_col: clfTarget,
      });
      setClfResult(res.data);
      message.success('分类分析完成');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '分类分析失败');
    } finally {
      setClfLoading(false);
    }
  };

  const handlePCA = async () => {
    if (!selectedId || pcaFeatures.length < 2) {
      message.warning('请选择至少2个特征');
      return;
    }
    setPcaLoading(true);
    try {
      const res = await mlAPI.pca({
        dataset_id: selectedId,
        features: pcaFeatures,
        n_components: nComponents,
      });
      setPcaResult(res.data);
      message.success('PCA 分析完成');
    } catch (err: any) {
      message.error(err.response?.data?.detail || 'PCA 分析失败');
    } finally {
      setPcaLoading(false);
    }
  };

  const buildKmeansScatterOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    if (!kmeansResult?.labels || kFeatures.length < 2) return null;
    const points = kmeansResult.points || kmeansResult.data || [];
    const labels = kmeansResult.labels || [];
    const clusterSet = [...new Set(labels)].sort() as number[];
    const series = clusterSet.map((cluster, idx) => {
      const clusterPoints = points
        .map((p: number[], i: number) => (labels[i] === cluster ? p : null))
        .filter(Boolean) as number[][];
      return {
        name: `Cluster ${cluster}`,
        type: 'scatter' as const,
        data: clusterPoints.map((p) => [p[0], p[1]]),
        symbolSize: 6,
        itemStyle: { color: WARM_COLORS[idx % WARM_COLORS.length] },
      };
    });
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      legend: {
        textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'value',
        name: kFeatures[0],
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      yAxis: {
        type: 'value',
        name: kFeatures[1],
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      series,
      grid: { top: 50, right: 20, bottom: 40, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const buildClusterSizesOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    if (!kmeansResult?.cluster_sizes) return null;
    const sizes = kmeansResult.cluster_sizes;
    const labels = Object.keys(sizes).map((k) => `Cluster ${k}`);
    const values = Object.values(sizes) as number[];
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: c.axisLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      series: [{
        type: 'bar',
        data: values,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#E8785A' },
            { offset: 1, color: '#D4A853' },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        barMaxWidth: 40,
      }],
      grid: { top: 30, right: 20, bottom: 40, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const buildActualVsPredictedOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    if (!regResult?.actual || !regResult?.predicted) return null;
    const data = regResult.actual.map((v: number, i: number) => [v, regResult.predicted[i]]);
    const allVals = [...regResult.actual, ...regResult.predicted];
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => `实际: ${params.value[0].toFixed(2)}<br/>预测: ${params.value[1].toFixed(2)}`,
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'value',
        name: '实际值',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      yAxis: {
        type: 'value',
        name: '预测值',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      series: [
        {
          type: 'scatter',
          data,
          symbolSize: 6,
          itemStyle: {
            color: new echarts.graphic.RadialGradient(0.5, 0.5, 0.5, [
              { offset: 0, color: 'rgba(232, 120, 90, 0.8)' },
              { offset: 1, color: 'rgba(232, 120, 90, 0.2)' },
            ]),
          },
        },
        {
          type: 'line',
          data: [[minV, minV], [maxV, maxV]],
          lineStyle: { color: '#5BA88A', type: 'dashed', width: 2 },
          symbol: 'none',
          tooltip: { show: false },
        },
      ],
      grid: { top: 40, right: 20, bottom: 40, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const buildFeatureImportanceOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    const importance = clfResult?.feature_importance || regResult?.coefficients;
    if (!importance) return null;
    const entries = Object.entries(importance).sort((a, b) => Math.abs(b[1] as number) - Math.abs(a[1] as number));
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'category',
        data: entries.map(([k]) => k),
        axisLine: { lineStyle: { color: c.axisLine } },
        axisLabel: { color: c.axisLabel, rotate: 30, fontFamily: "'Outfit', sans-serif" },
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      series: [{
        type: 'bar',
        data: entries.map(([, v]) => v as number),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#7B8EC8' },
            { offset: 1, color: '#5BA88A' },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        barMaxWidth: 30,
      }],
      grid: { top: 30, right: 20, bottom: 60, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const buildPcaVarianceOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    if (!pcaResult?.explained_variance) return null;
    const ev = pcaResult.explained_variance;
    const cumulative: number[] = [];
    ev.reduce((acc: number, val: number, i: number) => {
      cumulative[i] = acc + val;
      return cumulative[i];
    }, 0);
    const labels = ev.map((_: number, i: number) => `PC${i + 1}`);
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      legend: {
        data: ['解释方差', '累计方差'],
        textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: c.axisLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
      },
      yAxis: [
        {
          type: 'value',
          name: '方差比',
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
          nameTextStyle: { color: c.axisLabel },
        },
      ],
      series: [
        {
          name: '解释方差',
          type: 'bar',
          data: ev.map((v: number) => (v * 100).toFixed(2)),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#E8785A' },
              { offset: 1, color: '#D4A853' },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
          barMaxWidth: 30,
        },
        {
          name: '累计方差',
          type: 'line',
          data: cumulative.map((v: number) => (v * 100).toFixed(2)),
          smooth: true,
          lineStyle: { color: '#5BA88A', width: 2 },
          itemStyle: { color: '#5BA88A' },
        },
      ],
      grid: { top: 50, right: 20, bottom: 40, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const buildPcaScatterOption = (): echarts.EChartsOption | null => {
    const c = getChartColors();
    if (!pcaResult?.transformed) return null;
    const points = pcaResult.transformed;
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => `PC1: ${params.value[0].toFixed(3)}<br/>PC2: ${params.value[1].toFixed(3)}`,
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
      },
      xAxis: {
        type: 'value',
        name: 'PC1',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      yAxis: {
        type: 'value',
        name: 'PC2',
        axisLine: { lineStyle: { color: c.axisLine } },
        splitLine: { lineStyle: { color: c.splitLine } },
        axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        nameTextStyle: { color: c.axisLabel },
      },
      series: [{
        type: 'scatter',
        data: points.map((p: number[]) => [p[0], p[1]]),
        symbolSize: 6,
        itemStyle: {
          color: new echarts.graphic.RadialGradient(0.5, 0.5, 0.5, [
            { offset: 0, color: 'rgba(123, 142, 200, 0.8)' },
            { offset: 1, color: 'rgba(123, 142, 200, 0.2)' },
          ]),
        },
      }],
      grid: { top: 40, right: 20, bottom: 40, left: 60, containLabel: true },
      textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
    };
  };

  const allColumns = mlColumns?.all || [];
  const numericColumns = mlColumns?.numeric || [];
  const categoricalColumns = mlColumns?.categorical || [];

  const classificationReportColumns = [
    {
      title: '类别',
      dataIndex: 'label',
      key: 'label',
      render: (t: string) => <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>{t}</Text>,
    },
    {
      title: 'Precision',
      dataIndex: 'precision',
      key: 'precision',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toFixed(3) ?? '-'}</span>,
    },
    {
      title: 'Recall',
      dataIndex: 'recall',
      key: 'recall',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toFixed(3) ?? '-'}</span>,
    },
    {
      title: 'F1-Score',
      dataIndex: 'f1_score',
      key: 'f1_score',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v?.toFixed(3) ?? '-'}</span>,
    },
    {
      title: 'Support',
      dataIndex: 'support',
      key: 'support',
      render: (v: number) => <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v ?? '-'}</span>,
    },
  ];

  const tabItems = [
    {
      key: 'kmeans',
      label: <span><DotChartOutlined /> KMeans 聚类</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  特征选择
                </Text>
                <Select
                  mode="multiple"
                  style={{ width: '100%' }}
                  placeholder="选择特征列（至少2个）"
                  value={kFeatures}
                  onChange={setKFeatures}
                  options={numericColumns.map((c) => ({ label: c, value: c }))}
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  聚类数：{nClusters}
                </Text>
                <Slider min={2} max={10} value={nClusters} onChange={setNClusters} marks={{ 2: '2', 5: '5', 10: '10' }} />
              </div>
              <Button type="primary" onClick={handleKMeans} loading={kmeansLoading} icon={<ExperimentOutlined />}>
                执行聚类
              </Button>
            </Space>
          </Card>
          {kmeansResult && (
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                  <EChart option={buildKmeansScatterOption() || {}} style={{ height: 400 }} />
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                  <Card className="glass-card">
                    <Statistic
                      title="轮廓系数 (Silhouette Score)"
                      value={kmeansResult.silhouette_score?.toFixed(4) ?? '-'}
                      styles={{ content: { color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 24 } }}
                    />
                  </Card>
                  {kmeansResult.cluster_sizes && (
                    <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                      <EChart option={buildClusterSizesOption() || {}} style={{ height: 250 }} />
                    </Card>
                  )}
                </Space>
              </Col>
            </Row>
          )}
        </Space>
      ),
    },
    {
      key: 'regression',
      label: <span><LineChartOutlined /> 回归分析</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <Row gutter={16}>
                <Col xs={24} lg={16}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    特征选择
                  </Text>
                  <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="选择特征列"
                    value={regFeatures}
                    onChange={setRegFeatures}
                    options={numericColumns.map((c) => ({ label: c, value: c }))}
                  />
                </Col>
                <Col xs={24} lg={8}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    目标变量
                  </Text>
                  <Select
                    style={{ width: '100%' }}
                    placeholder="选择目标列"
                    value={regTarget}
                    onChange={setRegTarget}
                    options={numericColumns.map((c) => ({ label: c, value: c }))}
                  />
                </Col>
              </Row>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  模型类型
                </Text>
                <Select
                  style={{ width: 200 }}
                  value={regModel}
                  onChange={setRegModel}
                  options={[
                    { label: '线性回归', value: 'linear' },
                    { label: '随机森林', value: 'random_forest' },
                  ]}
                />
              </div>
              <Button type="primary" onClick={handleRegression} loading={regLoading} icon={<LineChartOutlined />}>
                执行回归
              </Button>
            </Space>
          </Card>
          {regResult && (
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                  <EChart option={buildActualVsPredictedOption() || {}} style={{ height: 400 }} />
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                  <Card className="glass-card">
                    <Statistic
                      title="R² Score"
                      value={regResult.r2?.toFixed(4) ?? '-'}
                      styles={{ content: { color: '#5BA88A', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 24 } }}
                    />
                  </Card>
                  <Card className="glass-card">
                    <Statistic
                      title="RMSE"
                      value={regResult.rmse?.toFixed(4) ?? '-'}
                      styles={{ content: { color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 24 } }}
                    />
                  </Card>
                  {regResult.coefficients && (
                    <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                      <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                        系数
                      </Text>
                      <EChart option={buildFeatureImportanceOption() || {}} style={{ height: 250 }} />
                    </Card>
                  )}
                </Space>
              </Col>
            </Row>
          )}
        </Space>
      ),
    },
    {
      key: 'classification',
      label: <span><BarChartOutlined /> 分类分析</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <Row gutter={16}>
                <Col xs={24} lg={16}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    特征选择
                  </Text>
                  <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="选择特征列"
                    value={clfFeatures}
                    onChange={setClfFeatures}
                    options={numericColumns.map((c) => ({ label: c, value: c }))}
                  />
                </Col>
                <Col xs={24} lg={8}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    目标变量
                  </Text>
                  <Select
                    style={{ width: '100%' }}
                    placeholder="选择分类目标"
                    value={clfTarget}
                    onChange={setClfTarget}
                    options={allColumns.map((c) => ({ label: c, value: c }))}
                  />
                </Col>
              </Row>
              <Button type="primary" onClick={handleClassification} loading={clfLoading} icon={<BarChartOutlined />}>
                执行分类
              </Button>
            </Space>
          </Card>
          {clfResult && (
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Card className="glass-card">
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 12 }}>
                    分类报告
                  </Text>
                  {clfResult.classification_report && (
                    <Table
                      dataSource={Object.entries(clfResult.classification_report)
                        .filter(([k]) => !['accuracy', 'macro avg', 'weighted avg'].includes(k))
                        .map(([k, v]: [string, any]) => ({
                          key: k,
                          label: k,
                          precision: v.precision,
                          recall: v.recall,
                          f1_score: v['f1-score'],
                          support: v.support,
                        }))}
                      columns={classificationReportColumns}
                      size="small"
                      pagination={false}
                      scroll={{ x: true }}
                    />
                  )}
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                  <Card className="glass-card">
                    <Statistic
                      title="准确率 (Accuracy)"
                      value={clfResult.accuracy?.toFixed(4) ?? '-'}
                      styles={{ content: { color: '#5BA88A', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 24 } }}
                    />
                  </Card>
                  {clfResult.feature_importance && (
                    <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                      <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                        特征重要性
                      </Text>
                      <EChart option={buildFeatureImportanceOption() || {}} style={{ height: 300 }} />
                    </Card>
                  )}
                </Space>
              </Col>
            </Row>
          )}
        </Space>
      ),
    },
    {
      key: 'pca',
      label: <span><FundOutlined /> PCA 降维</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  特征选择
                </Text>
                <Select
                  mode="multiple"
                  style={{ width: '100%' }}
                  placeholder="选择特征列（至少2个）"
                  value={pcaFeatures}
                  onChange={setPcaFeatures}
                  options={numericColumns.map((c) => ({ label: c, value: c }))}
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  主成分数：{nComponents}
                </Text>
                <Slider min={2} max={10} value={nComponents} onChange={setNComponents} marks={{ 2: '2', 5: '5', 10: '10' }} />
              </div>
              <Button type="primary" onClick={handlePCA} loading={pcaLoading} icon={<FundOutlined />}>
                执行 PCA
              </Button>
            </Space>
          </Card>
          {pcaResult && (
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    解释方差比
                  </Text>
                  <EChart option={buildPcaVarianceOption() || {}} style={{ height: 350 }} />
                </Card>
              </Col>
              <Col xs={24} lg={12}>
                <Card className="glass-card" styles={{ body: { padding: 16 } }}>
                  <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    前两个主成分散点图
                  </Text>
                  <EChart option={buildPcaScatterOption() || {}} style={{ height: 350 }} />
                </Card>
              </Col>
            </Row>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="fade-in mesh-bg">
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
            Machine Learning
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            机器学习分析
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
        <Tabs items={tabItems} />
      )}
    </div>
  );
};

export default MLAnalysis;
