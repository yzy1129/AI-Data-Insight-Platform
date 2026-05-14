import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
  const navigate = useNavigate();
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', textAlign: 'center', fontFamily: "'Outfit', 'PingFang SC', sans-serif",
      background: isDark ? '#0D0B0E' : '#f0f0f0',
    }}>
      <h1 style={{ fontSize: 120, fontWeight: 700, color: '#E8785A', lineHeight: 1, marginBottom: 0 }}>404</h1>
      <p style={{ fontSize: 20, color: isDark ? '#9C9590' : '#666', marginBottom: 32 }}>页面未找到</p>
      <button
        onClick={() => navigate('/dashboard')}
        style={{
          background: 'linear-gradient(135deg, #E8785A, #D4A853)', color: '#fff', border: 'none',
          padding: '14px 36px', borderRadius: 10, fontSize: 16, cursor: 'pointer',
          boxShadow: '0 4px 15px rgba(232,120,90,0.3)',
        }}
      >
        返回首页
      </button>
    </div>
  );
};

export default NotFound;
