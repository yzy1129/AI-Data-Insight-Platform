import React, { useState, useEffect } from 'react';
import { Card, Upload, Button, Table, Typography, App, Space, Tag, Popconfirm, Empty, Input, Form, Modal, Progress } from 'antd';
import { InboxOutlined, DeleteOutlined, EyeOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useDataStore } from '../../stores/dataStore';
import { dataAPI } from '../../api';
import { chunkUpload } from '../../utils/chunkUpload';
import type { PreviewData } from '../../types';

const { Text } = Typography;
const { Dragger } = Upload;

const CHUNK_THRESHOLD = 10 * 1024 * 1024; // 10MB

const DataUpload: React.FC = () => {
  const { datasets, fetchDatasets, deleteDataset, loading } = useDataStore();
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDatasets();
  }, []);

  const handleUpload = async (file: File, name?: string, description?: string) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['csv', 'xlsx', 'xls'].includes(ext)) {
      message.error('仅支持 CSV / Excel 文件');
      return false;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      if (file.size > CHUNK_THRESHOLD) {
        const result = await chunkUpload({
          file,
          name,
          description,
          onProgress: setUploadProgress,
          concurrency: 3,
        });
        if (result.success) {
          message.success('上传成功');
          fetchDatasets();
        } else {
          message.error(result.error || '上传失败');
        }
      } else {
        const formData = new FormData();
        formData.append('file', file);
        if (name) formData.append('name', name);
        if (description) formData.append('description', description);
        await dataAPI.upload(formData);
        message.success('上传成功');
        fetchDatasets();
      }
    } catch (err: any) {
      message.error(err.response?.data?.detail || '上传失败');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
    return false;
  };

  const beforeUpload = (file: File) => {
    setPendingFile(file);
    setNameModalVisible(true);
    return false;
  };

  const handleNameSubmit = () => {
    form.validateFields().then((values) => {
      if (pendingFile) {
        handleUpload(pendingFile, values.name, values.description);
      }
      setNameModalVisible(false);
      form.resetFields();
      setPendingFile(null);
    });
  };

  const handlePreview = async (id: number) => {
    setPreviewLoading(true);
    setPreviewVisible(true);
    try {
      const res = await dataAPI.previewDataset(id);
      setPreviewData(res.data);
    } catch {
      message.error('预览失败');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteDataset(id);
      message.success('删除成功');
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '名称',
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
        <Tag style={{
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          border: '1px solid rgba(232, 120, 90, 0.2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          fontWeight: 600,
        }}>
          {t.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: '大小',
      dataIndex: 'file_size',
      key: 'file_size',
      render: (s: number) => {
        let size: string;
        if (s < 1024) size = `${s} B`;
        else if (s < 1024 * 1024) size = `${(s / 1024).toFixed(1)} KB`;
        else size = `${(s / (1024 * 1024)).toFixed(1)} MB`;
        return <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{size}</span>;
      },
    },
    {
      title: '行数',
      dataIndex: 'row_count',
      key: 'row_count',
      render: (v: number) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v.toLocaleString()}</span>
      ),
    },
    {
      title: '列数',
      dataIndex: 'column_count',
      key: 'column_count',
      render: (v: number) => (
        <span className="data-mono" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{v}</span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => (
        <Tag style={{
          background: s === 'ready' ? 'rgba(91, 168, 138, 0.12)' : 'rgba(232, 120, 90, 0.12)',
          color: s === 'ready' ? '#5BA88A' : 'var(--accent)',
          border: `1px solid ${s === 'ready' ? 'rgba(91, 168, 138, 0.2)' : 'rgba(232, 120, 90, 0.2)'}`,
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
        }}>
          {s === 'ready' ? '就绪' : '处理中'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space size={4}>
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handlePreview(record.id)}
            style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-body)', fontSize: 13 }}
          >
            预览
          </Button>
          <Button
            type="text"
            onClick={() => navigate(`/analysis?dataset=${record.id}`)}
            style={{ color: 'var(--accent)', fontFamily: 'var(--font-body)', fontSize: 13 }}
          >
            分析
          </Button>
          <Popconfirm
            title="确认删除？"
            onConfirm={() => handleDelete(record.id)}
          >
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

  const previewColumns = previewData?.columns.map((col) => ({
    title: col,
    dataIndex: col,
    key: col,
    ellipsis: true,
    width: 150,
  }));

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
          Data Upload
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            color: 'var(--text-bright)',
          }}
        >
          数据上传与管理
        </div>
      </div>

      <Card className="glass-card fade-in fade-in-delay-1" style={{ marginBottom: 24 }}>
        <Dragger
          name="file"
          multiple={false}
          beforeUpload={beforeUpload}
          showUploadList={false}
          accept=".csv,.xlsx,.xls"
          disabled={uploading}
          style={{ background: 'transparent', border: '2px dashed var(--border)' }}
        >
          <div style={{ padding: '24px 0' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: 'var(--accent-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <CloudUploadOutlined style={{ color: 'var(--accent)', fontSize: 28 }} />
            </div>
            <p style={{ color: 'var(--text-primary)', fontSize: 15, fontFamily: 'var(--font-body)', fontWeight: 500, marginBottom: 4 }}>
              点击或拖拽文件到此处上传
            </p>
            <p style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)', fontSize: 13 }}>
              支持 CSV、Excel (.xlsx / .xls) 格式，大文件自动分片上传
            </p>
          </div>
        </Dragger>
        {uploading && uploadProgress > 0 && (
          <div style={{ marginTop: 16 }}>
            <Progress
              percent={uploadProgress}
              status="active"
              strokeColor={{ from: 'var(--accent)', to: 'var(--gold)' }}
              style={{ marginBottom: 8 }}
            />
            <Text style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
              {uploadProgress < 100 ? '正在上传分片...' : '正在合并文件...'}
            </Text>
          </div>
        )}
      </Card>

      <Card
        className="glass-card fade-in fade-in-delay-2"
        title={
          <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>
            数据集列表
          </span>
        }
      >
        <Table
          dataSource={datasets}
          columns={columns}
          rowKey="id"
          loading={loading}
          locale={{ emptyText: <Empty description="暂无数据集" /> }}
        />
      </Card>

      <Modal
        title="数据集信息"
        open={nameModalVisible}
        onOk={handleNameSubmit}
        onCancel={() => {
          setNameModalVisible(false);
          setPendingFile(null);
          form.resetFields();
        }}
        okText="上传"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" initialValues={{ name: pendingFile?.name?.split('.')[0] || '' }}>
          <Form.Item label="数据集名称" name="name" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="输入数据集名称" />
          </Form.Item>
          <Form.Item label="描述" name="description">
            <Input.TextArea placeholder="输入描述（可选）" rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="数据预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={900}
      >
        {previewLoading ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>加载中...</div>
        ) : previewData ? (
          <>
            <Text style={{ color: 'var(--text-muted)', marginBottom: 12, display: 'block', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              共 {previewData.total_rows} 行，显示前 {previewData.data.length} 行
            </Text>
            <Table
              dataSource={previewData.data}
              columns={previewColumns}
              rowKey={(_, i) => String(i)}
              scroll={{ x: true }}
              size="small"
              pagination={false}
            />
          </>
        ) : null}
      </Modal>
    </div>
  );
};

export default DataUpload;
