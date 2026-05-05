import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { teamService } from '../services';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const socket = io('http://localhost:6050');
    socketRef.current = socket;

    // Join personal room immediately for join request notifications
    socket.emit('join_user_room', user._id);

    // Also join all team chat rooms
    teamService.getAll()
      .then(res => {
        const myTeams = res.data.filter(t => t.members?.some(m => m._id === user._id));
        myTeams.forEach(t => socket.emit('join_team', t._id));
      })
      .catch(() => {});

    // New chat message from teammate
    socket.on('receive_message', (data) => {
      if (data.senderId === user._id) return;
      addNotification({
        type:   'message',
        icon:   '💬',
        title:  `${data.senderName} sent a message`,
        body:   data.message.length > 60 ? data.message.slice(0, 60) + '…' : data.message,
        teamId: data.teamId,
      });
    });

    // Someone requested to join YOUR team (leader only)
    socket.on('join_request', (data) => {
      addNotification({
        type:   'join_request',
        icon:   '🙋',
        title:  `${data.requesterName} wants to join ${data.teamName}`,
        body:   data.message || 'Tap to review the request',
        teamId: data.teamId,
      });
    });

    // Your request was approved
    socket.on('request_approved', (data) => {
      addNotification({
        type:   'approved',
        icon:   '✅',
        title:  'Your request was approved!',
        body:   `You are now a member of ${data.teamName}`,
        teamId: data.teamId,
      });
    });

    // Your request was rejected
    socket.on('request_rejected', (data) => {
      addNotification({
        type:   'rejected',
        icon:   '❌',
        title:  'Request declined',
        body:   `Your request to join ${data.teamName} was declined`,
        teamId: data.teamId,
      });
    });

    // Invitation to join a team
    socket.on('team_invite', (data) => {
      addNotification({
        type:   'invite',
        icon:   '📩',
        title:  `${data.inviterName} invited you to join ${data.teamName}!`,
        body:   'Tap to view the team and accept',
        teamId: data.teamId,
      });
    });

    // Ask for browser notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => { socket.disconnect(); };
  }, [user]);

  const addNotification = (data) => {
    const notification = { id: Date.now(), ...data, time: new Date(), read: false };
    setNotifications(prev => [notification, ...prev].slice(0, 30));
    setUnreadCount(c => c + 1);

    if (Notification.permission === 'granted') {
      new Notification(`CollabX — ${data.title}`, { body: data.body, icon: '/favicon.ico' });
    }
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearAll = () => { setNotifications([]); setUnreadCount(0); };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAllRead, clearAll }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be inside NotificationProvider');
  return ctx;
};
