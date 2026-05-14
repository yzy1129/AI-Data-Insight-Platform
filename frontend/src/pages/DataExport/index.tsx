import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, Radio, message, Space, Typography } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, FileExcelOutlined } from '@ant-design/icons';
import { exportAPI } from '../../api';

const { Text } = Typography;

const DataExport: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [format, setFormat] = useState('csv');
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await exportAPI.exportData(Number(id), format);
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export.${format === 'excel' ? 'xlsx' : format}`;
      a.click();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch {
      message.error('导出失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/upload')} style={{ marginBottom: 16 }}>
        返回数据管理
      </Button>
      <Card title="数据导出">
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Text strong>选择导出格式：</Text>
            <Radio.Group value={format} onChange={(e) => setFormat(e.target.value)} style={{ marginLeft: 16 }}>
              <Radio.Button value="csv"><FileExcelOutlined /> CSV</Radio.Button>
              <Radio.Button value="excel"><FileExcelOutlined /> Excel</Radio.Button>
            </Radio.Group>
          </div>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            loading={loading}
            onClick={handleExport}
            size="large"
          >
            导出数据
          </Button>
        </Space>
      </Card>
    </div>
  );
};

export default DataExport;
