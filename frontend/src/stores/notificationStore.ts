import { create } from 'zustand';

export interface NotificationItem {
  id: number;
  title: string;
  content: string;
  type: string;
  is_read: boolean;
  link?: string;
  created_at?: string;
}

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  ws: WebSocket | null;
  connected: boolean;
  setNotifications: (items: NotificationItem[]) => void;
  addNotification: (item: NotificationItem) => void;
  setUnreadCount: (count: number) => void;
  markRead: (id: number) => void;
  markAllRead: () => void;
  setWs: (ws: WebSocket | null) => void;
  setConnected: (connected: boolean) => void;
  connect: () => void;
  disconnect: () => void;
}

let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  ws: null,
  connected: false,

  setNotifications: (items) => set({ notifications: items }),
  addNotification: (item) =>
    set((state) => ({
      notifications: [item, ...state.notifications].slice(0, 50),
      unreadCount: state.unreadCount + 1,
    })),
  setUnreadCount: (count) => set({ unreadCount: count }),
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    })),
  setWs: (ws) => set({ ws }),
  setConnected: (connected) => set({ connected }),

  connect: () => {
    const { ws } = get();
    if (ws && ws.readyState === WebSocket.OPEN) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const socket = new WebSocket(`${protocol}//${host}/api/ws?token=${token}`);

    socket.onopen = () => {
      set({ connected: true });
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'ping' }));
        }
      }, 30000);
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'notification') {
          get().addNotification(msg.data);
        }
      } catch {}
    };

    socket.onclose = () => {
      set({ connected: false, ws: null });
      if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
      const token = localStorage.getItem('token');
      if (token) {
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => get().connect(), 3000);
      }
    };

    socket.onerror = () => {
      socket.close();
    };

    set({ ws: socket });
  },

  disconnect: () => {
    const { ws } = get();
    if (ws) {
      ws.close();
      set({ ws: null, connected: false });
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  },
}));
