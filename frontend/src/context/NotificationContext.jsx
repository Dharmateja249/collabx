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
    setNotifications([]);
    setUnreadCount(0);
    if (!user) return;

    // Connect socket
    const socket = io(process.env.REACT_APP_SOCKET_URL || window.location.origin, { auth: { token: localStorage.getItem('collabx_token') }, transports: ['websocket','polling'], tryAllTransports: true });
    socketRef.current = socket;

    // Join all teams the user belongs to
    socket.on('connect',()=>teamService.getAll()
      .then(res => {
        const myTeams = res.data.filter(t => t.members?.some(m => m._id === user._id));
        myTeams.forEach(t => socket.emit('join_team', t._id));
      })
      .catch(() => {}));

    // Listen for messages
    socket.on('receive_message', (data) => {
      // Don't notify for own messages
      if (data.senderId === user._id) return;

      const notification = {
        id: Date.now(),
        type: 'message',
        title: `${data.senderName} sent a message`,
        body: data.message.length > 50 ? data.message.slice(0, 50) + '…' : data.message,
        teamId: data.teamId,
        time: new Date(),
        read: false,
      };

      setNotifications(prev => [notification, ...prev].slice(0, 20));
      setUnreadCount(c => c + 1);

      // Browser notification if allowed
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(`CollabX — ${data.senderName}`, {
          body: data.message,
          icon: '/favicon.ico',
        });
      }
    });

    for(const event of ['team_invite','join_request','request_approved','request_rejected']){
      socket.on(event,data=>{
        const title=event==='team_invite'?'Team invitation':event==='join_request'?'New join request':event==='request_approved'?'Join request accepted':'Join request declined';
        setNotifications(prev=>[{id:crypto.randomUUID(),type:event,title,body:data.teamName||'',teamId:data.teamId,time:new Date(),read:false},...prev].slice(0,20));
        setUnreadCount(c=>c+1);
      });
    }
    // Request browser notification permission
    

    return () => { socket.disconnect(); };
  }, [user?._id]);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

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