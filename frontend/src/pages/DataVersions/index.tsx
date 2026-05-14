import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Table, Tag, Button, message, Upload } from 'antd';
import { ArrowLeftOutlined, UploadOutlined } from '@ant-design/icons';
import { dataAPI } from '../../api';
import { VersionInfo } from '../../types';

const DataVersions: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [versions, setVersions] = useState<VersionInfo[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchVersions = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await dataAPI.listVersions(Number(id));
      setVersions(res.data);
    } catch {
      message.error('获取版本列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVersions(); }, [id]);

  const columns = [
    { title: '版本', dataIndex: 'version', key: 'version', render: (v: number) => `v${v}` },
    { title: '名称', dataIndex: 'name', key: 'name' },
    { title: '行数', dataIndex: 'row_count', key: 'row_count', render: (v: number) => v?.toLocaleString() },
    { title: '列数', dataIndex: 'column_count', key: 'column_count' },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at' },
    {
      title: '状态', key: 'status',
      render: (_: unknown, record: VersionInfo) => record.is_current ? <Tag color="green">当前版本</Tag> : null,
    },
  ];

  const handleUpload = async (file: File) => {
    if (!id) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await dataAPI.uploadNewVersion(Number(id), formData);
      message.success('新版本上传成功');
      fetchVersions();
    } catch {
      message.error('上传失败');
    }
    return false;
  };

  return (
    <div style={{ padding: 24 }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/upload')} style={{ marginBottom: 16 }}>
        返回数据管理
      </Button>
      <Card
        title="数据集版本管理"
        extra={
          <Upload beforeUpload={handleUpload} showUploadList={false} accept=".csv,.xlsx,.xls">
            <Button icon={<UploadOutlined />} type="primary">上传新版本</Button>
          </Upload>
        }
      >
        <Table
          dataSource={versions}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default DataVersions;
