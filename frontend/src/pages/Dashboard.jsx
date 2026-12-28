import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hackathonService, teamService } from '../services';
import { Card, StatCard, Badge, SkillTag, Spinner, EmptyState, ProgressBar } from '../components/common';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([hackathonService.getAll(), teamService.getAll()])
      .then(([hRes, tRes]) => {
        setHackathons(hRes.data.slice(0, 4));
        setMyTeams(tRes.data.filter(t => t.members?.some(m => m._id === user?._id)).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <Spinner size="lg" />
    </div>
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div style={{ padding:'36px 40px', maxWidth:1100 }}>
      {/* Hero */}
      <div className="anim-fade-up" style={{ marginBottom:32, position:'relative' }}>
        <div style={{ fontSize:12, color:'var(--muted)', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:6 }}>{greeting} ✦</div>
        <h1 style={{ fontSize:34, fontWeight:900, letterSpacing:'-0.03em', lineHeight:1.1 }}>
          Hey, <span className="grad-text">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p style={{ color:'var(--muted)', fontSize:15, marginTop:8 }}>
          {user?.skills?.length > 0
            ? `You have ${user.skills.length} skills listed · ${hackathons.length} hackathons available`
            : 'Complete your profile to unlock teammate recommendations.'}
        </p>
      </div>

      {/* Stats */}
      <div className="dashboard-stats" style={{ display:'flex', gap:14, marginBottom:32 }}>
        <StatCard label="Hackathons" value={user?.hackathonsParticipated?.length || 0} color="#00c8ff" icon="⚡" delay="d1" />
        <StatCard label="Teams" value={user?.teams?.length || 0} color="#00ffaa" icon="◈" delay="d2" />
        <StatCard label="Skills" value={user?.skills?.length || 0} color="#b47aff" icon="◉" delay="d3" />
        <StatCard label="Status" value={user?.availability || '—'} color="#ff8c42" icon="●" delay="d4" />
      </div>

      <div className="dashboard-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24 }}>
        {/* Hackathons */}
        <div>
          <div className="anim-fade-up d2" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <h2 style={{ fontSize:14, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)' }}>Upcoming Hackathons</h2>
            <button onClick={() => navigate('/hackathons')} style={{ fontSize:12, color:'var(--accent)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>View all →</button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {hackathons.length === 0
              ? <EmptyState icon="⚡" title="No hackathons yet" />
              : hackathons.map((h, i) => {
                const colors = ['#00c8ff','#00ffaa','#b47aff','#ff8c42'];
                return (
                  <div key={h._id} className={`glass glass-hover anim-fade-up d${i+2}`} onClick={() => navigate(`/hackathons/${h._id}`)}
                    style={{ borderRadius:14, padding:'14px 18px', display:'flex', alignItems:'center', gap:14 }}>
                    <div style={{ width:3, height:40, borderRadius:4, background:colors[i%4], flexShrink:0 }} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:14, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{h.title}</div>
                      <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{h.themes?.slice(0,2).join(', ') || 'General'}</div>
                    </div>
                    <div style={{ fontSize:10, color:'var(--muted)', whiteSpace:'nowrap' }}>
                      {new Date(h.startDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}
                    </div>
                  </div>
                );
              })
            }
          </div>
        </div>

        {/* Right column */}
        <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
          {/* Skills */}
          <div>
            <div className="anim-fade-up d3" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h2 style={{ fontSize:14, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)' }}>Your Skills</h2>
              <button onClick={() => navigate('/portfolio')} style={{ fontSize:12, color:'var(--accent)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>Edit →</button>
            </div>
            <div className="glass anim-fade-up d3" style={{ borderRadius:14, padding:18 }}>
              {user?.skills?.length > 0
                ? <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                    {user.skills.map(s => <SkillTag key={s} skill={s} />)}
                  </div>
                : <EmptyState icon="🛠️" title="No skills yet" subtitle="Add skills in your portfolio" />
              }
            </div>
          </div>

          {/* Teams */}
          <div>
            <div className="anim-fade-up d4" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h2 style={{ fontSize:14, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)' }}>Your Teams</h2>
              <button onClick={() => navigate('/teams')} style={{ fontSize:12, color:'var(--accent)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>View all →</button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {myTeams.length === 0
                ? <div className="glass anim-fade-up d4" style={{ borderRadius:14 }}><EmptyState icon="◈" title="No teams yet" subtitle="Join a hackathon and form a team" /></div>
                : myTeams.map((t, i) => (
                    <div key={t._id} className={`glass glass-hover anim-fade-up d${i+4}`} onClick={() => navigate(`/teams/${t._id}`)} style={{ borderRadius:14, padding:'14px 18px' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                        <div>
                          <div style={{ fontWeight:700, fontSize:14 }}>{t.name}</div>
                          <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{t.hackathonId?.title}</div>
                        </div>
                        <span className={`badge ${t.isOpen ? 'badge-green' : 'badge-muted'}`}>{t.isOpen ? 'Open' : 'Full'}</span>
                      </div>
                      <ProgressBar value={t.members?.length || 0} max={t.hackathonId?.teamSize?.max || 5} />
                      <div style={{ fontSize:11, color:'var(--muted)', marginTop:6 }}>{t.members?.length}/{t.hackathonId?.teamSize?.max || 5} members</div>
                    </div>
                  ))
              }
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="anim-fade-up d5 dashboard-actions" style={{ marginTop:28, display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          { icon:'⚡', label:'Browse Hackathons', to:'/hackathons', color:'#00c8ff' },
          { icon:'✦', label:'Find Teammates', to:'/recommend', color:'#00ffaa' },
          { icon:'◧', label:'My Workspace', to:'/workspace', color:'#b47aff' },
          { icon:'▲', label:'Leaderboard', to:'/leaderboard', color:'#ff8c42' },
        ].map(a => (
          <div key={a.to} className="glass glass-hover" onClick={() => navigate(a.to)}
            style={{ borderRadius:14, padding:'16px 18px', display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:`${a.color}18`, border:`1px solid ${a.color}33`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>{a.icon}</div>
            <span style={{ fontSize:13, fontWeight:600 }}>{a.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}