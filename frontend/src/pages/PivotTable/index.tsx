import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Select, Button, Tabs, Typography, App, Space, Table, Empty, Spin,
} from 'antd';
import { TableOutlined, ExperimentOutlined } from '@ant-design/icons';
import { useDataStore } from '../../stores/dataStore';
import { pivotAPI, analysisAPI } from '../../api';
import type { ColumnInfo } from '../../types';

const { Text } = Typography;

const PivotTable: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [columns, setColumns] = useState<ColumnInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Pivot table
  const [indexCol, setIndexCol] = useState<string | undefined>();
  const [columnsCol, setColumnsCol] = useState<string | undefined>();
  const [valuesCol, setValuesCol] = useState<string | undefined>();
  const [aggFunc, setAggFunc] = useState('mean');
  const [pivotResult, setPivotResult] = useState<any>(null);

  // Aggregation
  const [groupBy, setGroupBy] = useState<string[]>([]);
  const [aggMappings, setAggMappings] = useState<Array<{ column: string; func: string }>>([{ column: '', func: 'mean' }]);
  const [aggResult, setAggResult] = useState<any>(null);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const loadColumns = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const res = await analysisAPI.getColumns(id);
      setColumns(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadColumns(selectedId);
      setPivotResult(null);
      setAggResult(null);
    }
  }, [selectedId, loadColumns]);

  const handlePivot = async () => {
    if (!selectedId || !indexCol || !valuesCol) {
      message.warning('请选择索引列和值列');
      return;
    }
    setActionLoading(true);
    try {
      const data: any = {
        dataset_id: selectedId,
        index_col: indexCol,
        values_col: valuesCol,
        aggfunc: aggFunc,
      };
      if (columnsCol) data.columns_col = columnsCol;
      const res = await pivotAPI.createPivot(data);
      setPivotResult(res.data);
      message.success('透视表生成成功');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '透视表生成失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAggregate = async () => {
    if (!selectedId || groupBy.length === 0) {
      message.warning('请选择分组列');
      return;
    }
    const validAggs = aggMappings.filter((a) => a.column && a.func);
    if (validAggs.length === 0) {
      message.warning('请添加至少一个聚合配置');
      return;
    }
    setActionLoading(true);
    try {
      const aggregations: Record<string, string> = {};
      validAggs.forEach((a) => { aggregations[a.column] = a.func; });
      const res = await pivotAPI.aggregate({
        dataset_id: selectedId,
        group_by: groupBy,
        aggregations,
      });
      setAggResult(res.data);
      message.success('聚合计算完成');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '聚合计算失败');
    } finally {
      setActionLoading(false);
    }
  };

  const allColumns = columns?.all || [];

  const buildPivotTableColumns = (): any[] => {
    if (!pivotResult?.columns || !pivotResult?.data) return [];
    return pivotResult.columns.map((col: string) => ({
      title: col,
      dataIndex: col,
      key: col,
      render: (v: any) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {v != null ? (typeof v === 'number' ? v.toFixed(2) : String(v)) : '-'}
        </span>
      ),
    }));
  };

  const buildPivotDataSource = (): any[] => {
    if (!pivotResult?.data) return [];
    return pivotResult.data.map((row: any, i: number) => {
      const record: any = { key: i };
      if (pivotResult.columns) {
        pivotResult.columns.forEach((col: string, j: number) => {
          record[col] = Array.isArray(row) ? row[j] : row[col];
        });
      }
      return record;
    });
  };

  const buildAggTableColumns = (): any[] => {
    if (!aggResult?.columns || !aggResult?.data) return [];
    return aggResult.columns.map((col: string) => ({
      title: col,
      dataIndex: col,
      key: col,
      render: (v: any) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {v != null ? (typeof v === 'number' ? v.toFixed(4) : String(v)) : '-'}
        </span>
      ),
    }));
  };

  const buildAggDataSource = (): any[] => {
    if (!aggResult?.data) return [];
    return aggResult.data.map((row: any, i: number) => {
      const record: any = { key: i };
      if (aggResult.columns) {
        aggResult.columns.forEach((col: string, j: number) => {
          record[col] = Array.isArray(row) ? row[j] : row[col];
        });
      }
      return record;
    });
  };

  const aggOptions = [
    { label: '均值 (mean)', value: 'mean' },
    { label: '求和 (sum)', value: 'sum' },
    { label: '计数 (count)', value: 'count' },
    { label: '最小值 (min)', value: 'min' },
    { label: '最大值 (max)', value: 'max' },
    { label: '中位数 (median)', value: 'median' },
    { label: '标准差 (std)', value: 'std' },
  ];

  const tabItems = [
    {
      key: 'pivot',
      label: <span><TableOutlined /> 透视表</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  索引列（行）
                </Text>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择索引列"
                  value={indexCol}
                  onChange={setIndexCol}
                  options={allColumns.map((c) => ({ label: c, value: c }))}
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  列分组（可选）
                </Text>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择列分组（可选）"
                  value={columnsCol}
                  onChange={setColumnsCol}
                  options={allColumns.map((c) => ({ label: c, value: c }))}
                  allowClear
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  值列
                </Text>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择值列"
                  value={valuesCol}
                  onChange={setValuesCol}
                  options={allColumns.map((c) => ({ label: c, value: c }))}
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  聚合函数
                </Text>
                <Select
                  style={{ width: '100%' }}
                  value={aggFunc}
                  onChange={setAggFunc}
                  options={aggOptions}
                />
              </div>
              <Button type="primary" onClick={handlePivot} loading={actionLoading} icon={<TableOutlined />}>
                生成透视表
              </Button>
            </Space>
          </Card>
          {pivotResult && (
            <Card className="glass-card">
              <Table
                dataSource={buildPivotDataSource()}
                columns={buildPivotTableColumns()}
                size="small"
                scroll={{ x: true }}
                pagination={{ pageSize: 20 }}
              />
            </Card>
          )}
        </Space>
      ),
    },
    {
      key: 'aggregate',
      label: <span><ExperimentOutlined /> 聚合计算</span>,
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Card className="glass-card">
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  分组列
                </Text>
                <Select
                  mode="multiple"
                  style={{ width: '100%' }}
                  placeholder="选择分组列"
                  value={groupBy}
                  onChange={setGroupBy}
                  options={allColumns.map((c) => ({ label: c, value: c }))}
                />
              </div>
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  聚合配置
                </Text>
                <Space orientation="vertical" size={8} style={{ width: '100%' }}>
                  {aggMappings.map((m, i) => (
                    <Space key={i}>
                      <Select
                        style={{ width: 250 }}
                        placeholder="选择列"
                        value={m.column || undefined}
                        onChange={(val) => {
                          const updated = [...aggMappings];
                          updated[i] = { ...updated[i], column: val };
                          setAggMappings(updated);
                        }}
                        options={allColumns.map((c) => ({ label: c, value: c }))}
                      />
                      <Select
                        style={{ width: 180 }}
                        value={m.func}
                        onChange={(val) => {
                          const updated = [...aggMappings];
                          updated[i] = { ...updated[i], func: val };
                          setAggMappings(updated);
                        }}
                        options={aggOptions}
                      />
                      {aggMappings.length > 1 && (
                        <Button
                          type="text"
                          danger
                          onClick={() => setAggMappings(aggMappings.filter((_, idx) => idx !== i))}
                        >
                          删除
                        </Button>
                      )}
                    </Space>
                  ))}
                  <Button
                    type="dashed"
                    block
                    onClick={() => setAggMappings([...aggMappings, { column: '', func: 'mean' }])}
                  >
                    添加聚合列
                  </Button>
                </Space>
              </div>
              <Button type="primary" onClick={handleAggregate} loading={actionLoading} icon={<ExperimentOutlined />}>
                执行聚合
              </Button>
            </Space>
          </Card>
          {aggResult && (
            <Card className="glass-card">
              <Table
                dataSource={buildAggDataSource()}
                columns={buildAggTableColumns()}
                size="small"
                scroll={{ x: true }}
                pagination={{ pageSize: 20 }}
              />
            </Card>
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
            Pivot Table
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            透视表与聚合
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

export default PivotTable;
