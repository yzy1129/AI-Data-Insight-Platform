import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '100vh', padding: 40, textAlign: 'center',
          fontFamily: "'Outfit', 'PingFang SC', sans-serif",
        }}>
          <h1 style={{ fontSize: 48, marginBottom: 16, color: '#E8785A' }}>Oops!</h1>
          <p style={{ fontSize: 18, color: '#666', marginBottom: 24 }}>页面发生了错误</p>
          <pre style={{
            background: '#f5f5f5', padding: 16, borderRadius: 8, maxWidth: 600,
            overflow: 'auto', fontSize: 13, color: '#999', marginBottom: 24,
          }}>
            {this.state.error?.message}
          </pre>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.href = '/'; }}
            style={{
              background: '#E8785A', color: '#fff', border: 'none', padding: '12px 32px',
              borderRadius: 8, fontSize: 16, cursor: 'pointer',
            }}
          >
            返回首页
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
