import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  /* ── Connect on user login ── */
  useEffect(() => {
    if (!user) {
      if (socket) socket.disconnect();
      setSocket(null);
      setConnected(false);
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    const newSocket = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('🔌 Socket connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
      setConnected(false);
    });

    /* ── Incoming notification ── */
    newSocket.on('notification', (payload) => {
      console.log('🔔 Notification:', payload);

      // Add to local list (max 50)
      setNotifications((prev) => [payload, ...prev].slice(0, 50));

      // Show toast
      const toastFn =
        payload.priority === 'success'
          ? toast.success
          : payload.priority === 'warning'
          ? toast.error
          : toast;

      toastFn(
        <div className="flex items-start space-x-2">
          <div>
            <p className="font-semibold">{payload.title}</p>
            <p className="text-xs opacity-90">{payload.message}</p>
          </div>
        </div>,
        { duration: 5000 }
      );

      // Play a subtle sound (optional)
      try {
        const audio = new Audio('/notification.mp3');
        audio.volume = 0.3;
        audio.play().catch(() => {}); // silent fail
      } catch (e) {}
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  /* ── Manual dismiss ── */
  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markOneRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        notifications,
        markAllRead,
        markOneRead,
        clearNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};