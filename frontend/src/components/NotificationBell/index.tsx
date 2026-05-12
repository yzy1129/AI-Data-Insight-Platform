import React, { useEffect } from 'react';
import { Badge, Dropdown, List, Typography, Button, Empty, Tag } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useNotificationStore, NotificationItem } from '../../stores/notificationStore';
import { notificationAPI } from '../../api';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

const typeColors: Record<string, string> = {
  info: '#1890ff',
  success: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
};

const NotificationBell: React.FC = () => {
  const {
    notifications,
    unreadCount,
    connected,
    setNotifications,
    setUnreadCount,
    markRead,
    markAllRead,
    connect,
  } = useNotificationStore();
  const navigate = useNavigate();

  useEffect(() => {
    connect();
    loadNotifications();
    return () => {
      useNotificationStore.getState().disconnect();
    };
  }, []);

  const loadNotifications = async () => {
    try {
      const [notiRes, countRes] = await Promise.all([
        notificationAPI.list(),
        notificationAPI.unreadCount(),
      ]);
      setNotifications(notiRes.data);
      setUnreadCount(countRes.data.count);
    } catch {}
  };

  const handleMarkRead = async (item: NotificationItem) => {
    try {
      await notificationAPI.markRead(item.id);
      markRead(item.id);
      if (item.link) {
        navigate(item.link);
      }
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      markAllRead();
    } catch {}
  };

  const dropdownContent = (
    <div
      style={{
        width: 360,
        maxHeight: 420,
        overflow: 'auto',
        background: 'var(--bg-elevated, #fff)',
        borderRadius: 12,
        boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        border: '1px solid var(--border)',
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <Text strong style={{ fontSize: 14, color: 'var(--text-bright)' }}>
          通知
          {connected && (
            <span
              style={{
                display: 'inline-block',
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#52c41a',
                marginLeft: 8,
              }}
            />
          )}
        </Text>
        {unreadCount > 0 && (
          <Button type="link" size="small" icon={<CheckOutlined />} onClick={handleMarkAllRead}>
            全部已读
          </Button>
        )}
      </div>
      {notifications.length === 0 ? (
        <div style={{ padding: '32px 16px' }}>
          <Empty description="暂无通知" />
        </div>
      ) : (
        <List
          dataSource={notifications}
          renderItem={(item: NotificationItem) => (
            <List.Item
              onClick={() => handleMarkRead(item)}
              style={{
                padding: '10px 16px',
                cursor: 'pointer',
                background: item.is_read ? 'transparent' : 'rgba(232, 120, 90, 0.04)',
                borderBottom: '1px solid var(--border)',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--hover-bg)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = item.is_read ? 'transparent' : 'rgba(232, 120, 90, 0.04)';
              }}
            >
              <List.Item.Meta
                title={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Text
                      strong={!item.is_read}
                      style={{
                        fontSize: 13,
                        color: 'var(--text-bright)',
                        flex: 1,
                      }}
                    >
                      {item.title}
                    </Text>
                    <Tag
                      color={typeColors[item.type] || 'default'}
                      style={{ fontSize: 10, lineHeight: '16px', margin: 0 }}
                    >
                      {item.type}
                    </Tag>
                  </div>
                }
                description={
                  <Text style={{ fontSize: 12, color: 'var(--text-muted)' }} ellipsis>
                    {item.content}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );

  return (
    <Dropdown
      popupRender={() => dropdownContent}
      trigger={['click']}
      placement="bottomRight"
    >
      <Badge count={unreadCount} size="small" offset={[-2, 4]}>
        <div
          style={{
            cursor: 'pointer',
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 8,
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--hover-bg)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <BellOutlined style={{ fontSize: 16, color: 'var(--text-secondary)' }} />
        </div>
      </Badge>
    </Dropdown>
  );
};

export default NotificationBell;
