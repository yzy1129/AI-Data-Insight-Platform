import React, { useEffect, useState, useRef } from 'react';
import { Card, Select, Button, Typography, Input, Spin, App, Row, Col, Space, Divider, Empty } from 'antd';
import { RobotOutlined, SendOutlined, FileTextOutlined, DownloadOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { useDataStore } from '../../stores/dataStore';
import { aiAPI, exportAPI, streamReport, streamChat } from '../../api';
import EChart, { buildChartOption } from '../../components/Charts/EChart';
import type { Report } from '../../types';
import { marked } from 'marked';

const { Text } = Typography;
const { TextArea } = Input;

const AIReport: React.FC = () => {
  const [searchParams] = useSearchParams();
  const reportId = searchParams.get('id');
  const { datasets, fetchDatasets } = useDataStore();
  const { message } = App.useApp();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [question, setQuestion] = useState('');
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [streamContent, setStreamContent] = useState('');
  const isStreamingRef = useRef(false);

  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatStreamRef = useRef('');

  useEffect(() => {
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (reportId) {
      aiAPI.getReport(Number(reportId)).then((res) => {
        setReport(res.data);
        setSelectedId(res.data.dataset_id);
      });
    }
  }, [reportId]);

  const handleGenerate = () => {
    if (!selectedId) {
      message.warning('请先选择数据集');
      return;
    }
    setGenerating(true);
    setStreamContent('');
    setReport(null);
    isStreamingRef.current = true;

    streamReport(
      { dataset_id: selectedId, question: question || undefined },
      {
        onChunk: (content) => {
          setStreamContent((prev) => prev + content);
        },
        onDone: (data) => {
          setReport({
            id: data.report_id,
            title: data.title,
            content: '',
            report_type: 'auto',
            chart_configs: data.chart_configs || [],
            dataset_id: selectedId,
            status: 'completed',
          } as Report);
          setGenerating(false);
          isStreamingRef.current = false;
          message.success('报告生成成功');
        },
        onError: (err) => {
          message.error(err.message || '生成失败');
          setGenerating(false);
          isStreamingRef.current = false;
        },
      },
    );
  };

  const handleChat = () => {
    if (!chatInput.trim() || !selectedId) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setChatInput('');
    setChatLoading(true);
    chatStreamRef.current = '';

    setChatMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    streamChat(
      { dataset_id: selectedId, message: userMsg, history: chatMessages },
      {
        onChunk: (content) => {
          chatStreamRef.current += content;
          const accumulated = chatStreamRef.current;
          setChatMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: 'assistant', content: accumulated };
            return updated;
          });
        },
        onDone: () => {
          setChatLoading(false);
        },
        onError: () => {
          setChatMessages((prev) => {
            const updated = [...prev];
            if (updated.length > 0 && updated[updated.length - 1].role === 'assistant') {
              updated[updated.length - 1] = { role: 'assistant', content: '请求失败，请稍后重试' };
            }
            return updated;
          });
          setChatLoading(false);
        },
      },
    );
  };

  const renderMarkdown = (content: string) => {
    try {
      const html = marked(content);
      return <div className="md-content" dangerouslySetInnerHTML={{ __html: html as string }} />;
    } catch {
      return <p style={{ color: 'var(--text-primary)' }}>{content}</p>;
    }
  };

  const displayContent = streamContent || report?.content || '';
  const displayCharts = report?.chart_configs || [];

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
          AI Report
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
            <RobotOutlined style={{ fontSize: 18 }} />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: 'var(--text-bright)',
            }}
          >
            AI 智能分析报告
          </div>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card className="glass-card fade-in fade-in-delay-1" style={{ marginBottom: 16 }}>
            <Space style={{ width: '100%' }} orientation="vertical" size={14}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Select
                  style={{ flex: 1, minWidth: 200 }}
                  placeholder="选择数据集"
                  value={selectedId}
                  onChange={setSelectedId}
                  options={datasets.map((d) => ({ label: d.name, value: d.id }))}
                />
                <Button
                  type="primary"
                  icon={<FileTextOutlined />}
                  loading={generating}
                  onClick={handleGenerate}
                  style={{ fontWeight: 600 }}
                >
                  生成报告
                </Button>
              </div>
              <TextArea
                placeholder="输入你想了解的问题（可选），例如：请分析销售趋势并给出建议"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={2}
                style={{
                  background: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                  borderRadius: 10,
                }}
              />
            </Space>
          </Card>

          {displayContent || generating ? (
            <Card className="glass-card fade-in fade-in-delay-2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 20,
                      color: 'var(--text-bright)',
                      marginBottom: 4,
                    }}
                  >
                    {report?.title || '正在生成报告...'}
                  </div>
                  {report?.created_at && (
                    <Text style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                      生成时间：{new Date(report.created_at).toLocaleString('zh-CN')}
                    </Text>
                  )}
                </div>
                {report && (
                  <Space>
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={async () => {
                        try {
                          const res = await exportAPI.exportReport(report.id, 'pdf');
                          const url = window.URL.createObjectURL(new Blob([res.data]));
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${report.title}.pdf`;
                          a.click();
                          window.URL.revokeObjectURL(url);
                          message.success('PDF 导出成功');
                        } catch {
                          message.error('PDF 导出失败');
                        }
                      }}
                    >
                      PDF
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={async () => {
                        try {
                          const res = await exportAPI.exportReport(report.id, 'word');
                          const url = window.URL.createObjectURL(new Blob([res.data]));
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${report.title}.docx`;
                          a.click();
                          window.URL.revokeObjectURL(url);
                          message.success('Word 导出成功');
                        } catch {
                          message.error('Word 导出失败');
                        }
                      }}
                    >
                      Word
                    </Button>
                  </Space>
                )}
              </div>
              <Divider style={{ margin: '20px 0', borderColor: 'var(--border)' }} />
              <div style={{ color: 'var(--text-primary)', lineHeight: 1.8, fontFamily: 'var(--font-body)' }}>
                {renderMarkdown(displayContent)}
                {generating && <span className="streaming-cursor" style={{ animation: 'blink 1s step-end infinite' }}>|</span>}
              </div>

              {displayCharts.length > 0 && (
                <>
                  <Divider style={{ margin: '24px 0', borderColor: 'var(--border)' }} />
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 18,
                      color: 'var(--text-bright)',
                      marginBottom: 16,
                    }}
                  >
                    自动生成的图表
                  </div>
                  <Row gutter={[16, 16]}>
                    {displayCharts.map((chart: any, i: number) => (
                      <Col xs={24} lg={12} key={i}>
                        <Card size="small" className="glass-card hover-lift" styles={{ body: { padding: '12px' } }}>
                          <EChart
                            option={buildChartOption(chart.type, chart.data, chart.title)}
                            style={{ height: 300 }}
                          />
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </>
              )}
            </Card>
          ) : (
            <Card className="glass-card fade-in fade-in-delay-2">
              <Empty description={'选择数据集后点击"生成报告"'} />
            </Card>
          )}
        </Col>

        <Col xs={24} lg={8}>
          <Card
            className="glass-card fade-in fade-in-delay-3"
            title={
              <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>
                数据问答
              </span>
            }
            style={{ height: '100%' }}
            styles={{ body: { display: 'flex', flexDirection: 'column', height: 'calc(100% - 57px)' } }}
          >
            <div
              style={{
                flex: 1,
                overflow: 'auto',
                marginBottom: 14,
                padding: '0 2px',
                maxHeight: 400,
              }}
            >
              {chatMessages.length === 0 ? (
                <Empty
                  description={
                    <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)', fontSize: 13 }}>
                      选择数据集后，可以在这里提问
                    </span>
                  }
                />
              ) : (
                chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    style={{
                      marginBottom: 12,
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div
                      className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'}
                      style={{
                        maxWidth: '85%',
                        padding: '10px 14px',
                        fontSize: 13,
                        lineHeight: 1.6,
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      {msg.content}
                      {msg.role === 'assistant' && i === chatMessages.length - 1 && chatLoading && (
                        <span style={{ animation: 'blink 1s step-end infinite' }}>|</span>
                      )}
                    </div>
                  </div>
                ))
              )}
              {chatLoading && chatMessages.length === 0 && (
                <div style={{ textAlign: 'center', padding: 10 }}>
                  <Spin size="small" />
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Input
                placeholder="输入问题..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onPressEnter={handleChat}
                disabled={!selectedId || chatLoading}
                style={{
                  background: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                  borderRadius: 10,
                }}
              />
              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={handleChat}
                disabled={!selectedId || chatLoading || !chatInput.trim()}
                style={{ borderRadius: 10 }}
              />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AIReport;
