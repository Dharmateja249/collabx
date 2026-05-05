import { useEffect, useState } from 'react';
import { userService } from '../services';
import { Avatar, SkillTag, Spinner, PageHeader } from '../components/common';

const ACHIEVEMENT_COLORS = {
  hackathon_win: '#ffd700', open_source: '#00ffaa',
  certification: '#00c8ff', project: '#b47aff',
  award: '#ff8c42', other: '#4a6080',
};
const ACHIEVEMENT_ICONS = {
  hackathon_win:'🏆', open_source:'🔧', certification:'📜',
  project:'◧', award:'🥇', other:'✦',
};

export default function Leaderboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userService.getAll().then(res => {
      const scored = res.data.map(u => ({
        ...u,
        score:
          (u.hackathonsParticipated?.length || 0) * 30 +
          (u.teams?.length || 0) * 20 +
          (u.skills?.length || 0) * 5 +
          (u.achievements?.filter(a => a.type === 'hackathon_win').length || 0) * 50 +
          (u.achievements?.filter(a => a.type === 'award').length || 0) * 40 +
          (u.achievements?.filter(a => a.type === 'certification').length || 0) * 20 +
          (u.achievements?.filter(a => ['project','open_source'].includes(a.type)).length || 0) * 15,
      })).sort((a, b) => b.score - a.score);
      setUsers(scored);
    }).finally(() => setLoading(false));
  }, []);

  const RANK_STYLES = [
    { bg:'linear-gradient(135deg,rgba(255,215,0,0.12),rgba(255,215,0,0.04))', border:'rgba(255,215,0,0.3)', color:'#ffd700', medal:'🥇' },
    { bg:'linear-gradient(135deg,rgba(192,192,192,0.12),rgba(192,192,192,0.04))', border:'rgba(192,192,192,0.3)', color:'#c0c0c0', medal:'🥈' },
    { bg:'linear-gradient(135deg,rgba(205,127,50,0.12),rgba(205,127,50,0.04))', border:'rgba(205,127,50,0.3)', color:'#cd7f32', medal:'🥉' },
  ];

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  const top3 = users.slice(0, 3);
  const rest = users.slice(3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const podiumHeights = [170, 210, 150];
  const podiumRanks = [1, 0, 2];

  return (
    <div style={{ padding:'36px 40px', maxWidth:860 }}>
      <PageHeader title="Leaderboard" subtitle="Ranked by hackathon wins, achievements, teams & skills" />

      {/* Scoring legend */}
      <div className="glass anim-fade-up" style={{ borderRadius:14, padding:'12px 18px', marginBottom:24, display:'flex', gap:20, flexWrap:'wrap' }}>
        <span style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', alignSelf:'center' }}>Points:</span>
        {[
          { label:'Hackathon Win', pts:50, color:'#ffd700' },
          { label:'Award', pts:40, color:'#ff8c42' },
          { label:'Hackathon', pts:30, color:'#00c8ff' },
          { label:'Team', pts:20, color:'#00ffaa' },
          { label:'Certification', pts:20, color:'#b47aff' },
          { label:'Skill', pts:5, color:'#4a6080' },
        ].map(s => (
          <div key={s.label} style={{ display:'flex', alignItems:'center', gap:4, fontSize:12 }}>
            <span style={{ fontWeight:700, color:s.color }}>+{s.pts}</span>
            <span style={{ color:'var(--muted)' }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Podium */}
      {top3.length > 0 && (
        <div className="anim-fade-up" style={{ display:'flex', gap:14, marginBottom:28, alignItems:'flex-end' }}>
          {podiumOrder.map((u, i) => {
            const rs = RANK_STYLES[podiumRanks[i]];
            return (
              <div key={u._id} className="glass" style={{ flex:1, borderRadius:20, padding:20, background:rs.bg, border:`1px solid ${rs.border}`, display:'flex', flexDirection:'column', alignItems:'center', gap:10, minHeight:podiumHeights[i], justifyContent:'center', position:'relative' }}>
                <div style={{ position:'absolute', top:-14, fontSize:26 }}>{rs.medal}</div>
                <div style={{ marginTop:8 }}><Avatar name={u.name} size="lg" index={podiumRanks[i]} /></div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontWeight:700, fontSize:14 }}>{u.name}</div>
                  <div style={{ fontSize:11, color:'var(--muted)', marginTop:2 }}>{u.college || 'Student'}</div>
                </div>
                {/* Top achievements */}
                {u.achievements?.length > 0 && (
                  <div style={{ display:'flex', gap:4, flexWrap:'wrap', justifyContent:'center' }}>
                    {u.achievements.slice(0,3).map((a, ai) => (
                      <span key={ai} style={{ fontSize:14 }}>{ACHIEVEMENT_ICONS[a.type] || '✦'}</span>
                    ))}
                  </div>
                )}
                <div style={{ fontSize:22, fontWeight:900, color:rs.color }}>{u.score}</div>
                <div style={{ fontSize:10, color:'var(--muted)', letterSpacing:'0.06em' }}>POINTS</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rest */}
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {rest.map((u, i) => (
          <div key={u._id} className={`glass glass-hover anim-fade-up d${Math.min(i+1,6)}`} style={{ borderRadius:14, padding:'14px 20px', display:'flex', alignItems:'center', gap:16 }}>
            <div style={{ width:32, height:32, borderRadius:10, background:'var(--card)', border:'1px solid var(--border2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, color:'var(--muted)', flexShrink:0 }}>{i+4}</div>
            <Avatar name={u.name} size="sm" index={i % 4} />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:600, fontSize:14, marginBottom:4 }}>{u.name}</div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                {u.achievements?.slice(0,3).map((a, ai) => (
                  <span key={ai} style={{ fontSize:11, padding:'2px 8px', borderRadius:100, background:`${ACHIEVEMENT_COLORS[a.type] || '#4a6080'}18`, border:`1px solid ${ACHIEVEMENT_COLORS[a.type] || '#4a6080'}33`, color:ACHIEVEMENT_COLORS[a.type] || '#4a6080' }}>
                    {ACHIEVEMENT_ICONS[a.type]} {a.title.length > 20 ? a.title.slice(0,20)+'…' : a.title}
                  </span>
                ))}
                {u.skills?.slice(0,2).map(s => <SkillTag key={s} skill={s} />)}
              </div>
            </div>
            <div style={{ display:'flex', gap:14, fontSize:12, color:'var(--muted)', flexShrink:0 }}>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontWeight:700, color:'#ffd700', fontSize:14 }}>{u.achievements?.length || 0}</div>
                <div>Achievements</div>
              </div>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontWeight:700, color:'var(--text)', fontSize:14 }}>{u.hackathonsParticipated?.length || 0}</div>
                <div>Hacks</div>
              </div>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontWeight:700, color:'var(--accent)', fontSize:16 }}>{u.score}</div>
                <div>pts</div>
              </div>
            </div>
          </div>
        ))}
        {users.length === 0 && <div style={{ textAlign:'center', padding:48, color:'var(--muted)' }}>No users yet.</div>}
      </div>
    </div>
  );
}
