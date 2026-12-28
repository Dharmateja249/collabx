import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';

export default function NotificationBell() {
  const { notifications, unreadCount, markAllRead, clearAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  // Close when clicking outside
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    setOpen(v => !v);
    if (!open) markAllRead();
  };

  const handleClick = (n) => {
    setOpen(false);
    if(n.type==='team_invite'){navigate('/invitations');return;}
    if (n.teamId) navigate(`/teams/${n.teamId}`);
  };

  const timeAgo = (date) => {
    const secs = Math.floor((new Date() - new Date(date)) / 1000);
    if (secs < 60) return 'just now';
    if (secs < 3600) return `${Math.floor(secs/60)}m ago`;
    if (secs < 86400) return `${Math.floor(secs/3600)}h ago`;
    return `${Math.floor(secs/86400)}d ago`;
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button aria-label="Notifications" aria-expanded={open} onClick={handleOpen} style={{ position:'relative', width:36, height:36, borderRadius:10, border:'1px solid var(--border2)', background: open?'rgba(0,200,255,0.1)':'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, transition:'all 0.2s' }}>
        🔔
        {unreadCount > 0 && (
          <span style={{ position:'absolute', top:-4, right:-4, minWidth:18, height:18, borderRadius:99, background:'linear-gradient(135deg,#ff4f9a,#ff8c42)', color:'white', fontSize:10, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', padding:'0 4px', fontFamily:'Outfit', animation:'pulse-glow 2s infinite' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{ position:'absolute', top:44, right:0, width:'min(320px, 85vw)', background:'var(--card)', border:'1px solid var(--border2)', borderRadius:16, overflow:'hidden', zIndex:1000, boxShadow:'0 24px 60px rgba(0,0,0,0.5)', backdropFilter:'blur(24px)' }}
          className="anim-pop">
          {/* Header */}
          <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ fontWeight:700, fontSize:14 }}>Notifications</span>
            {notifications.length > 0 && (
              <button onClick={clearAll} style={{ fontSize:11, color:'var(--muted)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>Clear all</button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight:360, overflowY:'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding:'32px 16px', textAlign:'center', color:'var(--muted)', fontSize:13 }}>
                <div style={{ fontSize:28, marginBottom:8 }}>🔔</div>
                No notifications yet
              </div>
            ) : (
              notifications.map(n => (
                <div key={n.id} onClick={() => handleClick(n)}
                  style={{ padding:'12px 16px', borderBottom:'1px solid rgba(17,34,64,0.5)', cursor:'pointer', background: n.read?'transparent':'rgba(0,200,255,0.04)', transition:'background 0.2s', display:'flex', gap:12, alignItems:'flex-start' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(0,200,255,0.06)'}
                  onMouseLeave={e => e.currentTarget.style.background=n.read?'transparent':'rgba(0,200,255,0.04)'}>
                  <div style={{ width:36, height:36, borderRadius:10, background:'rgba(0,200,255,0.1)', border:'1px solid rgba(0,200,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
                    💬
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:600, marginBottom:3 }}>{n.title}</div>
                    <div style={{ fontSize:12, color:'var(--muted)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{n.body}</div>
                    <div style={{ fontSize:10, color:'var(--muted)', marginTop:4, opacity:0.7 }}>{timeAgo(n.time)}</div>
                  </div>
                  {!n.read && <div style={{ width:7, height:7, borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:4 }} />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}