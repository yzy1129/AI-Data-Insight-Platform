import React, { useEffect, useState } from 'react';
import {
  Card, Typography, App, Row, Col, Empty, Spin, Tag, Button, Popconfirm, Space,
} from 'antd';
import { StarOutlined, StarFilled, DeleteOutlined, BarChartOutlined } from '@ant-design/icons';
import { chartsAPI } from '../../api';
import EChart, { buildChartOption } from '../../components/Charts/EChart';
import type { SavedChart } from '../../types';

const { Text } = Typography;

const SavedCharts: React.FC = () => {
  const { message } = App.useApp();
  const [charts, setCharts] = useState<SavedChart[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCharts = async () => {
    setLoading(true);
    try {
      const res = await chartsAPI.listCharts();
      setCharts(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCharts();
  }, []);

  const handleToggleFavorite = async (id: number) => {
    try {
      await chartsAPI.toggleFavorite(id);
      setCharts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, is_favorite: c.is_favorite ? 0 : 1 } : c))
      );
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await chartsAPI.deleteChart(id);
      message.success('删除成功');
      setCharts((prev) => prev.filter((c) => c.id !== id));
    } catch {
      message.error('删除失败');
    }
  };

  const chartTypeColors: Record<string, { bg: string; color: string; border: string }> = {
    line: { bg: 'rgba(232, 120, 90, 0.12)', color: 'var(--accent)', border: 'rgba(232, 120, 90, 0.2)' },
    bar: { bg: 'rgba(212, 168, 83, 0.12)', color: '#D4A853', border: 'rgba(212, 168, 83, 0.2)' },
    pie: { bg: 'rgba(91, 168, 138, 0.12)', color: '#5BA88A', border: 'rgba(91, 168, 138, 0.2)' },
    scatter: { bg: 'rgba(123, 142, 200, 0.12)', color: '#7B8EC8', border: 'rgba(123, 142, 200, 0.2)' },
    heatmap: { bg: 'rgba(196, 125, 90, 0.12)', color: '#C47D5A', border: 'rgba(196, 125, 90, 0.2)' },
    histogram: { bg: 'rgba(184, 150, 74, 0.12)', color: '#B8964A', border: 'rgba(184, 150, 74, 0.2)' },
    boxplot: { bg: 'rgba(74, 155, 122, 0.12)', color: '#4A9B7A', border: 'rgba(74, 155, 122, 0.2)' },
  };

  const chartTypeLabels: Record<string, string> = {
    line: '折线图',
    bar: '柱状图',
    pie: '饼图',
    scatter: '散点图',
    heatmap: '热力图',
    histogram: '直方图',
    boxplot: '箱线图',
  };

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
            Saved Charts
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
              <BarChartOutlined style={{ fontSize: 18 }} />
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 26,
                color: 'var(--text-bright)',
              }}
            >
              已保存图表
            </div>
          </div>
        </div>
        <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
          共 {charts.length} 个图表
        </Text>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : charts.length === 0 ? (
        <Card className="glass-card">
          <Empty description="暂无保存的图表" />
        </Card>
      ) : (
        <Row gutter={[16, 16]}>
          {charts.map((chart) => {
            const tc = chartTypeColors[chart.chart_type] || chartTypeColors.bar;
            return (
              <Col xs={24} lg={12} key={chart.id}>
                <Card
                  className="glass-card hover-lift"
                  styles={{ body: { padding: 16 } }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                      <Text
                        strong
                        ellipsis
                        style={{
                          color: 'var(--text-bright)',
                          fontFamily: 'var(--font-body)',
                          fontWeight: 600,
                          fontSize: 14,
                        }}
                      >
                        {chart.title}
                      </Text>
                      <Tag
                        style={{
                          background: tc.bg,
                          color: tc.color,
                          border: `1px solid ${tc.border}`,
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10,
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {chartTypeLabels[chart.chart_type] || chart.chart_type}
                      </Tag>
                    </div>
                    <Space size={4} style={{ flexShrink: 0 }}>
                      <Button
                        type="text"
                        icon={chart.is_favorite ? <StarFilled style={{ color: '#D4A853' }} /> : <StarOutlined style={{ color: 'var(--text-muted)' }} />}
                        onClick={() => handleToggleFavorite(chart.id)}
                      />
                      <Popconfirm title="确认删除？" onConfirm={() => handleDelete(chart.id)}>
                        <Button type="text" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    </Space>
                  </div>
                  <EChart
                    option={buildChartOption(chart.chart_type, chart.chart_config, chart.title)}
                    style={{ height: 300 }}
                  />
                  {chart.created_at && (
                    <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11, display: 'block', marginTop: 8 }}>
                      {new Date(chart.created_at).toLocaleString('zh-CN')}
                    </Text>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
};

export default SavedCharts;
