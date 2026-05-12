import React, { useEffect, useState } from 'react';
import {
  Card, Select, Button, Input, Typography, App, Space, Table, Tag,
  Form, Popconfirm, Switch, Empty, Spin,
} from 'antd';
import {
  PlusOutlined, PlayCircleOutlined, DeleteOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import { scheduleAPI, dataAPI } from '../../api';
import type { Dataset, ScheduledTask } from '../../types';

const { Text } = Typography;

const Schedule: React.FC = () => {
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [schedules, setSchedules] = useState<ScheduledTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchDatasets = async () => {
    try {
      const res = await dataAPI.listDatasets();
      setDatasets(res.data);
    } catch {
    }
  };

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await scheduleAPI.listSchedules();
      setSchedules(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
    fetchSchedules();
  }, []);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      setCreating(true);
      await scheduleAPI.createSchedule({
        dataset_id: values.dataset_id,
        name: values.name,
        interval_hours: values.interval_hours,
      });
      message.success('定时任务创建成功');
      form.resetFields();
      fetchSchedules();
    } catch (err: any) {
      if (err.response) {
        message.error(err.response?.data?.detail || '创建失败');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await scheduleAPI.toggleSchedule(id);
      setSchedules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s))
      );
      message.success('状态已更新');
    } catch {
      message.error('操作失败');
    }
  };

  const handleRunNow = async (id: number) => {
    try {
      await scheduleAPI.runNow(id);
      message.success('任务已触发执行');
      fetchSchedules();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '执行失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await scheduleAPI.deleteSchedule(id);
      message.success('删除成功');
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      render: (t: string) => (
        <Text strong style={{ color: 'var(--text-bright)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>
          {t}
        </Text>
      ),
    },
    {
      title: '类型',
      dataIndex: 'task_type',
      key: 'task_type',
      render: (t: string) => (
        <Tag style={{
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          border: '1px solid rgba(232, 120, 90, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {t || 'analysis'}
        </Tag>
      ),
    },
    {
      title: '数据集ID',
      dataIndex: 'dataset_id',
      key: 'dataset_id',
      render: (v: number) => {
        const ds = datasets.find((d) => d.id === v);
        return (
          <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
            {ds ? ds.name : v}
          </span>
        );
      },
    },
    {
      title: '状态',
      key: 'status',
      render: (_: any, record: ScheduledTask) => (
        <Switch
          checked={record.is_active}
          onChange={() => handleToggle(record.id)}
          checkedChildren="启用"
          unCheckedChildren="禁用"
        />
      ),
    },
    {
      title: '上次运行',
      dataIndex: 'last_run',
      key: 'last_run',
      render: (t: string | null) => (
        <span style={{ color: t ? 'var(--text-muted)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          {t ? new Date(t).toLocaleString('zh-CN') : '从未运行'}
        </span>
      ),
    },
    {
      title: '下次运行',
      dataIndex: 'next_run',
      key: 'next_run',
      render: (t: string | null) => (
        <span style={{ color: t ? 'var(--text-secondary)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          {t ? new Date(t).toLocaleString('zh-CN') : '-'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ScheduledTask) => (
        <Space size={4}>
          <Button
            type="text"
            icon={<PlayCircleOutlined />}
            onClick={() => handleRunNow(record.id)}
            style={{ color: '#5BA88A', fontFamily: 'var(--font-body)', fontSize: 13 }}
          >
            立即运行
          </Button>
          <Popconfirm title="确认删除？" onConfirm={() => handleDelete(record.id)}>
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              style={{ fontFamily: 'var(--font-body)', fontSize: 13 }}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
          Schedule
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'rgba(91, 168, 138, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#5BA88A',
            }}
          >
            <ClockCircleOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            定时任务
          </div>
        </div>
      </div>

      {/* Create Form */}
      <Card
        className="glass-card fade-in fade-in-delay-1"
        title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>创建定时任务</span>}
        style={{ marginBottom: 24 }}
      >
        <Form form={form} layout="inline" style={{ flexWrap: 'wrap', gap: 12 }}>
          <Form.Item
            name="dataset_id"
            rules={[{ required: true, message: '请选择数据集' }]}
            style={{ marginBottom: 12 }}
          >
            <Select
              style={{ width: 250 }}
              placeholder="选择数据集"
              options={datasets.map((d) => ({ label: `${d.name} (${d.file_type.toUpperCase()})`, value: d.id }))}
            />
          </Form.Item>
          <Form.Item
            name="name"
            rules={[{ required: true, message: '请输入任务名称' }]}
            style={{ marginBottom: 12 }}
          >
            <Input placeholder="任务名称" style={{ width: 200 }} />
          </Form.Item>
          <Form.Item
            name="interval_hours"
            initialValue={24}
            rules={[{ required: true, message: '请输入间隔小时数' }]}
            style={{ marginBottom: 12 }}
          >
            <Space.Compact style={{ width: 220 }}>
              <Input type="number" placeholder="间隔（小时）" style={{ width: 150 }} />
              <Button disabled style={{ pointerEvents: 'none' }}>小时</Button>
            </Space.Compact>
          </Form.Item>
          <Form.Item style={{ marginBottom: 12 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} loading={creating}>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* Schedule List */}
      <Card
        className="glass-card fade-in fade-in-delay-2"
        title={<span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>任务列表</span>}
      >
        <Table
          dataSource={schedules}
          columns={columns}
          rowKey="id"
          loading={loading}
          scroll={{ x: true }}
          locale={{ emptyText: <Empty description="暂无定时任务" /> }}
        />
      </Card>
    </div>
  );
};

export default Schedule;
