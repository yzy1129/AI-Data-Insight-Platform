import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Select, Button, Tabs, Typography, App, Space, Row, Col,
  Statistic, Slider, Input, Form, Empty, Spin, Tag, Table, Divider,
} from 'antd';
import {
  ClearOutlined, DeleteOutlined, SwapOutlined,
  FilterOutlined, EditOutlined, ToolOutlined,
} from '@ant-design/icons';
import { useDataStore } from '../../stores/dataStore';
import { cleaningAPI, analysisAPI } from '../../api';
import type { MissingSummary, ColumnInfo } from '../../types';

const { Text } = Typography;

const DataCleaning: React.FC = () => {
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [columns, setColumns] = useState<ColumnInfo | null>(null);
  const [missingSummary, setMissingSummary] = useState<MissingSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Fill missing
  const [fillStrategy, setFillStrategy] = useState('mean');
  const [fillColumns, setFillColumns] = useState<string[]>([]);
  const [fillValue, setFillValue] = useState<string>('');

  // Remove duplicates
  const [dupColumns, setDupColumns] = useState<string[]>([]);
  const [dupKeep, setDupKeep] = useState('first');

  // Remove outliers
  const [outlierColumns, setOutlierColumns] = useState<string[]>([]);
  const [outlierMethod, setOutlierMethod] = useState('iqr');
  const [outlierFactor, setOutlierFactor] = useState(1.5);

  // Column operations
  const [renameMapping, setRenameMapping] = useState<Array<{ from: string; to: string }>>([{ from: '', to: '' }]);
  const [dropColumns, setDropColumns] = useState<string[]>([]);

  // Type conversion
  const [typeConversions, setTypeConversions] = useState<Array<{ column: string; dtype: string }>>([{ column: '', dtype: 'float' }]);

  // Row filter
  const [filterColumn, setFilterColumn] = useState<string | undefined>();
  const [filterOperator, setFilterOperator] = useState('eq');
  const [filterValue, setFilterValue] = useState('');

  useEffect(() => {
    fetchDatasets();
  }, []);

  const loadData = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const [colsRes, missingRes] = await Promise.all([
        analysisAPI.getColumns(id),
        cleaningAPI.getMissingSummary(id),
      ]);
      setColumns(colsRes.data);
      setMissingSummary(missingRes.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadData(selectedId);
  }, [selectedId, loadData]);

  const handleFillMissing = async () => {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      const data: any = { dataset_id: selectedId, strategy: fillStrategy };
      if (fillColumns.length > 0) data.columns = fillColumns;
      if (fillStrategy === 'value' && fillValue) data.fill_value = fillValue;
      const res = await cleaningAPI.fillMissing(data);
      message.success(`填充完成：${res.data.filled_count ?? res.data.message ?? '操作成功'}`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '填充失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveDuplicates = async () => {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      const data: any = { dataset_id: selectedId, keep: dupKeep };
      if (dupColumns.length > 0) data.columns = dupColumns;
      const res = await cleaningAPI.removeDuplicates(data);
      message.success(`去重完成：移除了 ${res.data.removed_count ?? 0} 条重复记录`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '去重失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveOutliers = async () => {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      const data: any = { dataset_id: selectedId, method: outlierMethod, factor: outlierFactor };
      if (outlierColumns.length > 0) data.columns = outlierColumns;
      const res = await cleaningAPI.removeOutliers(data);
      message.success(`异常值处理完成：移除了 ${res.data.removed_count ?? 0} 行`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '异常值处理失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRenameColumns = async () => {
    if (!selectedId) return;
    const validMappings = renameMapping.filter((m) => m.from && m.to);
    if (validMappings.length === 0) {
      message.warning('请添加至少一个有效的列名映射');
      return;
    }
    setActionLoading(true);
    try {
      const mapping: Record<string, string> = {};
      validMappings.forEach((m) => { mapping[m.from] = m.to; });
      const res = await cleaningAPI.renameColumns({ dataset_id: selectedId, mapping });
      message.success(`列重命名完成：${res.data.renamed_count ?? validMappings.length} 列`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '重命名失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDropColumns = async () => {
    if (!selectedId || dropColumns.length === 0) {
      message.warning('请选择要删除的列');
      return;
    }
    setActionLoading(true);
    try {
      const res = await cleaningAPI.dropColumns({ dataset_id: selectedId, columns: dropColumns });
      message.success(`列删除完成：${res.data.dropped_count ?? dropColumns.length} 列`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '删除列失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConvertTypes = async () => {
    if (!selectedId) return;
    const validConversions = typeConversions.filter((c) => c.column && c.dtype);
    if (validConversions.length === 0) {
      message.warning('请添加至少一个有效的类型转换');
      return;
    }
    setActionLoading(true);
    try {
      const conversions: Record<string, string> = {};
      validConversions.forEach((c) => { conversions[c.column] = c.dtype; });
      const res = await cleaningAPI.convertTypes({ dataset_id: selectedId, conversions });
      message.success(`类型转换完成：${res.data.converted_count ?? validConversions.length} 列`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '类型转换失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFilterRows = async () => {
    if (!selectedId || !filterColumn || !filterValue) {
      message.warning('请填写完整的过滤条件');
      return;
    }
    setActionLoading(true);
    try {
      const res = await cleaningAPI.filterRows({
        dataset_id: selectedId,
        column: filterColumn,
        operator: filterOperator,
        value: filterValue,
      });
      message.success(`行过滤完成：剩余 ${res.data.remaining_count ?? '?'} 行`);
      loadData(selectedId);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '过滤失败');
    } finally {
      setActionLoading(false);
    }
  };

  const missingDetails = missingSummary
    ? Object.entries(missingSummary.details)
        .filter(([, v]) => v.count > 0)
        .map(([col, info]) => ({
          key: col,
          column: col,
          count: info.count,
          percentage: info.percentage,
          dtype: info.dtype,
        }))
    : [];

  const missingColumns = [
    {
      title: '列名',
      dataIndex: 'column',
      key: 'column',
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
        }}>{t}</Tag>
      ),
    },
    {
      title: '缺失数',
      dataIndex: 'count',
      key: 'count',
      render: (v: number) => <span className="data-mono" style={{ color: '#E85D5D', fontSize: 13 }}>{v.toLocaleString()}</span>,
    },
    {
      title: '缺失率',
      dataIndex: 'percentage',
      key: 'percentage',
      render: (v: number) => <span className="data-mono" style={{ color: v > 50 ? '#E85D5D' : 'var(--text-secondary)', fontSize: 13 }}>{v.toFixed(1)}%</span>,
    },
  ];

  const allColumns = columns?.all || [];
  const numericColumns = columns?.numeric || [];

  const fillStrategyOptions = [
    { label: '均值 (Mean)', value: 'mean' },
    { label: '中位数 (Median)', value: 'median' },
    { label: '众数 (Mode)', value: 'mode' },
    { label: '前向填充 (ffill)', value: 'ffill' },
    { label: '后向填充 (bfill)', value: 'bfill' },
    { label: '零值填充', value: 'zero' },
    { label: '自定义值', value: 'value' },
    { label: '删除缺失行', value: 'drop' },
  ];

  const tabItems = [
    {
      key: 'fill',
      label: (
        <span><EditOutlined /> 填充缺失值</span>
      ),
      children: (
        <Card className="glass-card">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                填充策略
              </Text>
              <Select
                style={{ width: '100%' }}
                value={fillStrategy}
                onChange={setFillStrategy}
                options={fillStrategyOptions}
              />
            </div>
            {fillStrategy === 'value' && (
              <div>
                <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  填充值
                </Text>
                <Input
                  placeholder="输入填充值"
                  value={fillValue}
                  onChange={(e) => setFillValue(e.target.value)}
                />
              </div>
            )}
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                选择列（留空则对所有列操作）
              </Text>
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                placeholder="选择列（可选）"
                value={fillColumns}
                onChange={setFillColumns}
                options={allColumns.map((c) => ({ label: c, value: c }))}
                allowClear
              />
            </div>
            <Button type="primary" onClick={handleFillMissing} loading={actionLoading} icon={<EditOutlined />}>
              执行填充
            </Button>
          </Space>
        </Card>
      ),
    },
    {
      key: 'duplicates',
      label: (
        <span><DeleteOutlined /> 去重</span>
      ),
      children: (
        <Card className="glass-card">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                去重列（留空则按所有列判断）
              </Text>
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                placeholder="选择列（可选）"
                value={dupColumns}
                onChange={setDupColumns}
                options={allColumns.map((c) => ({ label: c, value: c }))}
                allowClear
              />
            </div>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                保留策略
              </Text>
              <Select
                style={{ width: '100%' }}
                value={dupKeep}
                onChange={setDupKeep}
                options={[
                  { label: '保留第一条', value: 'first' },
                  { label: '保留最后一条', value: 'last' },
                  { label: '全部删除', value: 'false' },
                ]}
              />
            </div>
            <Button type="primary" onClick={handleRemoveDuplicates} loading={actionLoading} icon={<DeleteOutlined />}>
              执行去重
            </Button>
          </Space>
        </Card>
      ),
    },
    {
      key: 'outliers',
      label: (
        <span><ClearOutlined /> 异常值处理</span>
      ),
      children: (
        <Card className="glass-card">
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                检测方法
              </Text>
              <Select
                style={{ width: '100%' }}
                value={outlierMethod}
                onChange={setOutlierMethod}
                options={[
                  { label: 'IQR 方法', value: 'iqr' },
                  { label: 'Z-Score 方法', value: 'zscore' },
                ]}
              />
            </div>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                选择列（留空则对所有数值列操作）
              </Text>
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                placeholder="选择列（可选）"
                value={outlierColumns}
                onChange={setOutlierColumns}
                options={numericColumns.map((c) => ({ label: c, value: c }))}
                allowClear
              />
            </div>
            <div>
              <Text style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                因子：{outlierFactor}
              </Text>
              <Slider
                min={0.5}
                max={5}
                step={0.1}
                value={outlierFactor}
                onChange={setOutlierFactor}
                marks={{ 0.5: '0.5', 1.5: '1.5', 3: '3', 5: '5' }}
              />
            </div>
            <Button type="primary" onClick={handleRemoveOutliers} loading={actionLoading} icon={<ClearOutlined />}>
              处理异常值
            </Button>
          </Space>
        </Card>
      ),
    },
    {
      key: 'columns',
      label: (
        <span><SwapOutlined /> 列操作</span>
      ),
      children: (
        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Card
              className="glass-card"
              title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>列重命名</span>}
            >
              <Space orientation="vertical" size={12} style={{ width: '100%' }}>
                {renameMapping.map((m, i) => (
                  <Space key={i} style={{ width: '100%' }}>
                    <Select
                      style={{ width: 200 }}
                      placeholder="原列名"
                      value={m.from || undefined}
                      onChange={(val) => {
                        const updated = [...renameMapping];
                        updated[i] = { ...updated[i], from: val };
                        setRenameMapping(updated);
                      }}
                      options={allColumns.map((c) => ({ label: c, value: c }))}
                    />
                    <span style={{ color: 'var(--text-muted)' }}>→</span>
                    <Input
                      style={{ width: 200 }}
                      placeholder="新列名"
                      value={m.to}
                      onChange={(e) => {
                        const updated = [...renameMapping];
                        updated[i] = { ...updated[i], to: e.target.value };
                        setRenameMapping(updated);
                      }}
                    />
                    {renameMapping.length > 1 && (
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => setRenameMapping(renameMapping.filter((_, idx) => idx !== i))}
                      />
                    )}
                  </Space>
                ))}
                <Button
                  type="dashed"
                  block
                  onClick={() => setRenameMapping([...renameMapping, { from: '', to: '' }])}
                >
                  添加映射
                </Button>
                <Button type="primary" onClick={handleRenameColumns} loading={actionLoading} icon={<SwapOutlined />}>
                  执行重命名
                </Button>
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              className="glass-card"
              title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>删除列</span>}
            >
              <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                <Select
                  mode="multiple"
                  style={{ width: '100%' }}
                  placeholder="选择要删除的列"
                  value={dropColumns}
                  onChange={setDropColumns}
                  options={allColumns.map((c) => ({ label: c, value: c }))}
                />
                <Button type="primary" danger onClick={handleDropColumns} loading={actionLoading} icon={<DeleteOutlined />}>
                  删除选中列
                </Button>
              </Space>
            </Card>
          </Col>
        </Row>
      ),
    },
    {
      key: 'types',
      label: (
        <span><ToolOutlined /> 类型转换</span>
      ),
      children: (
        <Card className="glass-card">
          <Space orientation="vertical" size={12} style={{ width: '100%' }}>
            {typeConversions.map((c, i) => (
              <Space key={i} style={{ width: '100%' }}>
                <Select
                  style={{ width: 250 }}
                  placeholder="选择列"
                  value={c.column || undefined}
                  onChange={(val) => {
                    const updated = [...typeConversions];
                    updated[i] = { ...updated[i], column: val };
                    setTypeConversions(updated);
                  }}
                  options={allColumns.map((col) => ({ label: col, value: col }))}
                />
                <span style={{ color: 'var(--text-muted)' }}>→</span>
                <Select
                  style={{ width: 180 }}
                  value={c.dtype}
                  onChange={(val) => {
                    const updated = [...typeConversions];
                    updated[i] = { ...updated[i], dtype: val };
                    setTypeConversions(updated);
                  }}
                  options={[
                    { label: 'float', value: 'float' },
                    { label: 'int', value: 'int' },
                    { label: 'str', value: 'str' },
                    { label: 'datetime', value: 'datetime' },
                    { label: 'bool', value: 'bool' },
                    { label: 'category', value: 'category' },
                  ]}
                />
                {typeConversions.length > 1 && (
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => setTypeConversions(typeConversions.filter((_, idx) => idx !== i))}
                  />
                )}
              </Space>
            ))}
            <Button
              type="dashed"
              block
              onClick={() => setTypeConversions([...typeConversions, { column: '', dtype: 'float' }])}
            >
              添加转换
            </Button>
            <Button type="primary" onClick={handleConvertTypes} loading={actionLoading} icon={<ToolOutlined />}>
              执行类型转换
            </Button>
          </Space>
        </Card>
      ),
    },
    {
      key: 'filter',
      label: (
        <span><FilterOutlined /> 行过滤</span>
      ),
      children: (
        <Card className="glass-card">
          <Space size={12} wrap>
            <Select
              style={{ width: 200 }}
              placeholder="选择列"
              value={filterColumn}
              onChange={setFilterColumn}
              options={allColumns.map((c) => ({ label: c, value: c }))}
            />
            <Select
              style={{ width: 150 }}
              value={filterOperator}
              onChange={setFilterOperator}
              options={[
                { label: '等于 (==)', value: 'eq' },
                { label: '不等于 (!=)', value: 'ne' },
                { label: '大于 (>)', value: 'gt' },
                { label: '大于等于 (>=)', value: 'gte' },
                { label: '小于 (<)', value: 'lt' },
                { label: '小于等于 (<=)', value: 'lte' },
                { label: '包含', value: 'contains' },
              ]}
            />
            <Input
              style={{ width: 200 }}
              placeholder="输入值"
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
              onPressEnter={handleFilterRows}
            />
            <Button type="primary" onClick={handleFilterRows} loading={actionLoading} icon={<FilterOutlined />}>
              执行过滤
            </Button>
          </Space>
        </Card>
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
            Data Cleaning
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            数据清洗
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
        <>
          {/* Missing Value Summary */}
          {missingSummary && (
            <Card
              className="glass-card"
              title={
                <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>
                  缺失值概览
                </span>
              }
              style={{ marginBottom: 24 }}
            >
              <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col xs={8}>
                  <Statistic
                    title="总行数"
                    value={missingSummary.total_rows}
                    styles={{ content: { color: 'var(--text-bright)', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 22 } }}
                  />
                </Col>
                <Col xs={8}>
                  <Statistic
                    title="总缺失值"
                    value={missingSummary.total_missing}
                    styles={{ content: { color: missingSummary.total_missing > 0 ? '#E85D5D' : '#5BA88A', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 22 } }}
                  />
                </Col>
                <Col xs={8}>
                  <Statistic
                    title="含缺失值的列"
                    value={missingSummary.columns_with_missing}
                    styles={{ content: { color: missingSummary.columns_with_missing > 0 ? 'var(--accent)' : '#5BA88A', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 22 } }}
                  />
                </Col>
              </Row>
              {missingDetails.length > 0 && (
                <Table
                  dataSource={missingDetails}
                  columns={missingColumns}
                  size="small"
                  pagination={false}
                  scroll={{ x: true }}
                />
              )}
              {missingDetails.length === 0 && (
                <Text style={{ color: '#5BA88A', fontFamily: 'var(--font-body)' }}>
                  没有缺失值，数据完整！
                </Text>
              )}
            </Card>
          )}

          {/* Cleaning Operations */}
          <Card className="glass-card">
            <Tabs items={tabItems} />
          </Card>
        </>
      )}
    </div>
  );
};

export default DataCleaning;
