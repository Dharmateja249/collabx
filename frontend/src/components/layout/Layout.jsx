import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common';
import NotificationBell from '../common/NotificationBell';

const NAV = [
  { to:'/dashboard',   icon:'⊞', label:'Dashboard'       },
  { to:'/hackathons',  icon:'⚡', label:'Hackathons'      },
  { to:'/invitations', icon:'✉', label:'Invitations' },
  { to:'/teams',       icon:'◈', label:'Teams'           },
  { to:'/recommend',   icon:'✦', label:'Find Teammates'  },
  { to:'/ai-team',     icon:'🤖', label:'AI Team Builder' },
  { to:'/skill-gap',   icon:'🔍', label:'Skill Gap'       },
  { to:'/workspace', icon:'▤', label:'Workspace' },
  { to:'/tasks',       icon:'📋', label:'Task Dashboard'  },
  { to:'/showcase',    icon:'🚀', label:'Showcase'        },
  { to:'/ideas',       icon:'💡', label:'Idea Generator'  },
  { to:'/portfolio',   icon:'◉', label:'Portfolio'       },
  { to:'/leaderboard', icon:'▲', label:'Leaderboard'     },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen,setMenuOpen]=useState(false);
  useEffect(()=>{setMenuOpen(false)},[location.pathname]);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('collabx_theme') !== 'light');

  useEffect(() => {
    document.documentElement.dataset.theme=darkMode?'dark':'light';
    if (darkMode) {
      document.documentElement.style.setProperty('--bg','#04070f');
      document.documentElement.style.setProperty('--surface','#080d1a');
      document.documentElement.style.setProperty('--card','#0c1424');
      document.documentElement.style.setProperty('--border','#112240');
      document.documentElement.style.setProperty('--border2','#1a3357');
      document.documentElement.style.setProperty('--text','#e8f0fe');
      document.documentElement.style.setProperty('--muted','#a0b1c9');
      localStorage.setItem('collabx_theme','dark');
    } else {
      document.documentElement.style.setProperty('--bg','#f0f4ff');
      document.documentElement.style.setProperty('--surface','#e8eeff');
      document.documentElement.style.setProperty('--card','#ffffff');
      document.documentElement.style.setProperty('--border','#d0d8f0');
      document.documentElement.style.setProperty('--border2','#b8c4e0');
      document.documentElement.style.setProperty('--text','#0a1628');
      document.documentElement.style.setProperty('--muted','#4c607f');
      localStorage.setItem('collabx_theme','light');
    }
  }, [darkMode]);

  return (
    <div className="app-shell" style={{ display:'flex', height:'100vh', background:'var(--bg)', overflow:'hidden' }}>
      {menuOpen && <button className="nav-backdrop" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}
      <aside id="app-navigation" className={`app-sidebar ${menuOpen?'is-open':''}`} style={{ width:220, flexShrink:0, background: darkMode?'linear-gradient(180deg,rgba(8,13,26,0.98),rgba(4,7,15,0.99))':'linear-gradient(180deg,rgba(255,255,255,0.98),rgba(240,244,255,0.99))', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', padding:'20px 12px', overflow:'hidden', position:'relative' }}>
        <div style={{ position:'absolute', top:-60, left:-60, width:200, height:200, borderRadius:'50%', background:'radial-gradient(circle,rgba(0,200,255,0.08),transparent 70%)', pointerEvents:'none' }} />
        <div style={{ padding:'0 6px', marginBottom:24 }}>
          <div style={{ fontSize:22, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1 }}>
            <span style={{ background:'linear-gradient(135deg,#00c8ff,#0077ff)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Collab</span>
            <span style={{ color:'var(--text)' }}>X</span>
          </div>
          <div style={{ fontSize:9, color:'var(--muted)', letterSpacing:'0.16em', textTransform:'uppercase', marginTop:3 }}>Hackathon · Team-up</div>
        </div>
        <nav aria-label="Main navigation" style={{ flex:1, display:'flex', flexDirection:'column', gap:2, overflowY:'auto' }}>
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive?' active':''}`}>
              <span style={{ fontSize:13, width:18, textAlign:'center' }}>{icon}</span>
              <span style={{ fontSize:12 }}>{label}</span>
            </NavLink>
          ))}
        </nav>
        {user && (
          <div style={{ borderTop:'1px solid var(--border)', paddingTop:12, marginTop:12 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 8px', marginBottom:4 }}>
              <Avatar name={user.name} size="sm" index={0} />
              <div style={{ overflow:'hidden', flex:1 }}>
                <div style={{ fontSize:12, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user.name}</div>
                <div style={{ fontSize:10, color:'var(--muted)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user.email}</div>
              </div>
            </div>
            <button onClick={async () => { try { await logout(); navigate('/login'); } catch { window.alert('Sign out failed. Please try again.'); } }}
              style={{ width:'100%', textAlign:'left', padding:'7px 10px', fontSize:12, color:'var(--muted)', background:'transparent', border:'none', cursor:'pointer', borderRadius:8, transition:'all 0.2s', fontFamily:'Outfit' }}
              onMouseEnter={e=>{e.target.style.color='#ff5a5a';e.target.style.background='rgba(255,90,90,0.06)';}}
              onMouseLeave={e=>{e.target.style.color='var(--muted)';e.target.style.background='transparent';}}>
              → Sign out
            </button>
          </div>
        )}
      </aside>
      <div className="app-content" style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden',minWidth:0 }}>
        <div style={{ height:52, borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'flex-end', padding:'0 20px', background: darkMode?'rgba(4,7,15,0.8)':'rgba(255,255,255,0.8)', backdropFilter:'blur(12px)', flexShrink:0, gap:10 }}>
          <button className="mobile-menu" aria-label="Toggle navigation" aria-controls="app-navigation" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>☰</button>
          <button onClick={()=>setDarkMode(d=>!d)} style={{ width:36, height:36, borderRadius:10, border:'1px solid var(--border2)', background:'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, transition:'all 0.2s' }} aria-label="Toggle color theme" title={darkMode?'Light Mode':'Dark Mode'}>
            {darkMode ? '☀️' : '🌙'}
          </button>
          <NotificationBell />
          {user && (
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'4px 10px', borderRadius:10, border:'1px solid var(--border2)' }}>
              <Avatar name={user.name} size="sm" index={0} />
              <span style={{ fontSize:13, fontWeight:600 }}>{user.name}</span>
            </div>
          )}
        </div>
        <main style={{ flex:1, overflowY:'auto' }} className="mesh-bg app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}