import { useEffect, useState } from 'react';
import { hackathonService, userService, teamService } from '../services';
import { Avatar, SkillTag, Spinner, PageHeader, EmptyState } from '../components/common';
import { useAuth } from '../context/AuthContext';

// ── Algorithm ──────────────────────────────────────────────────────────────
function buildOptimalTeam(candidates, mySkills, hackathon, teamSize = 4) {
  const needed = hackathon?.themes?.map(t => t.toLowerCase()) || [];

  // Score each candidate
  const scored = candidates.map(c => {
    const skills = c.skills?.map(s => s.toLowerCase()) || [];
    const overlap = mySkills.filter(s => skills.includes(s)).length;
    const unique   = skills.filter(s => !mySkills.includes(s)).length;
    const avBonus  = c.availability === 'available' ? 15 : 0;
    const achBonus = (c.achievements?.length || 0) * 5;
    return { ...c, _score: unique * 20 + (c.skills?.length || 0) * 5 + avBonus + achBonus - overlap * 3 };
  });

  // Greedy: pick members that maximise combined unique skills
  const team = [];
  const coveredSkills = new Set(mySkills);

  scored.sort((a, b) => b._score - a._score);
  for (const c of scored) {
    if (team.length >= teamSize - 1) break;
    const newSkills = (c.skills || []).filter(s => !coveredSkills.has(s.toLowerCase()));
    if (newSkills.length > 0 || team.length < 2) {
      team.push({ ...c, uniqueContribution: newSkills });
      newSkills.forEach(s => coveredSkills.add(s.toLowerCase()));
    }
  }
  return { team, coveredSkills: [...coveredSkills] };
}

function TeamMemberCard({ member, index }) {
  const colors = ['#00c8ff','#00ffaa','#b47aff','#ff8c42'];
  const color  = colors[index % 4];
  return (
    <div className="glass" style={{ borderRadius:16, padding:'18px 20px', borderLeft:`3px solid ${color}` }}>
      <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:12 }}>
        <Avatar name={member.name} size="md" index={index} />
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700, fontSize:15 }}>{member.name}</div>
          <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>
            {member.college || 'Student'} · <span style={{ color: member.availability==='available'?'#00ffaa':'#4a6080' }}>{member.availability||'available'}</span>
          </div>
        </div>
        <div style={{ textAlign:'center', padding:'6px 12px', borderRadius:10, background:`${color}11`, border:`1px solid ${color}33` }}>
          <div style={{ fontSize:18, fontWeight:900, color }}>{member._score}</div>
          <div style={{ fontSize:9, color:'var(--muted)' }}>FIT SCORE</div>
        </div>
      </div>
      {member.uniqueContribution?.length > 0 && (
        <div>
          <div style={{ fontSize:11, color:'var(--muted)', marginBottom:6 }}>Unique skills they bring:</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
            {member.uniqueContribution.map(s => (
              <span key={s} style={{ fontFamily:'JetBrains Mono', fontSize:11, background:'rgba(0,255,170,0.08)', border:'1px solid rgba(0,255,170,0.25)', color:'#00ffaa', padding:'3px 10px', borderRadius:6 }}>✦ {s}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AITeamRecommendation() {
  const { user } = useAuth();
  const [hackathons, setHackathons]     = useState([]);
  const [selected, setSelected]         = useState(null);
  const [candidates, setCandidates]     = useState([]);
  const [result, setResult]             = useState(null);
  const [loading, setLoading]           = useState(true);
  const [building, setBuilding]         = useState(false);
  const [teamSize, setTeamSize]         = useState(4);
  const [inviteSent, setInviteSent]     = useState({});
  const [myTeams, setMyTeams]           = useState([]);

  useEffect(() => {
    Promise.all([hackathonService.getAll(), userService.getAll(), teamService.getAll()])
      .then(([hRes, uRes, tRes]) => {
        setHackathons(hRes.data);
        setCandidates(uRes.data.filter(u => u._id !== user?._id));
        setMyTeams(tRes.data.filter(t => t.leader?._id === user?._id));
        if (hRes.data.length > 0) setSelected(hRes.data[0]);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const buildTeam = () => {
    setBuilding(true);
    setResult(null);
    setTimeout(() => {
      const mySkills = user?.skills?.map(s => s.toLowerCase()) || [];
      const res = buildOptimalTeam(candidates, mySkills, selected, teamSize);
      setResult(res);
      setBuilding(false);
    }, 1500);
  };

  const handleInvite = async (memberId, teamId) => {
    try {
      await teamService.invite(teamId, memberId);
      setInviteSent(s => ({ ...s, [`${memberId}_${teamId}`]: true }));
    } catch(e) { alert(e.response?.data?.message || 'Could not invite'); }
  };

  const allSkills = result ? [...new Set(candidates.flatMap(c => c.skills||[]))] : [];
  const coveredPct = result ? Math.round((result.coveredSkills.length / Math.max(allSkills.length, 1)) * 100) : 0;

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1000 }}>
      <PageHeader title="AI Team Builder" subtitle="Automatically compose the optimal team for any hackathon" />

      {/* Config panel */}
      <div className="glass anim-fade-up" style={{ borderRadius:18, padding:'24px 28px', marginBottom:24 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:16, alignItems:'end' }}>
          <div>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:8 }}>Select Hackathon</label>
            <select value={selected?._id||''} onChange={e => setSelected(hackathons.find(h=>h._id===e.target.value))}
              style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
              {hackathons.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:8 }}>Team Size</label>
            <select value={teamSize} onChange={e=>setTeamSize(Number(e.target.value))}
              style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
              {[2,3,4,5,6].map(n => <option key={n} value={n}>{n} members (including you)</option>)}
            </select>
          </div>
          <button onClick={buildTeam} disabled={building||!selected} className="btn-primary" style={{ padding:'11px 28px', fontSize:14, whiteSpace:'nowrap' }}>
            {building ? <span style={{ display:'flex', alignItems:'center', gap:8 }}><span style={{ width:14, height:14, borderRadius:'50%', border:'2px solid rgba(4,7,15,0.3)', borderTopColor:'#04070f', animation:'spin-slow 0.8s linear infinite', display:'inline-block' }} />Building…</span> : '⚡ Build Optimal Team'}
          </button>
        </div>

        {selected?.themes?.length > 0 && (
          <div style={{ marginTop:16, display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
            <span style={{ fontSize:12, color:'var(--muted)' }}>Themes:</span>
            {selected.themes.map(t => <span key={t} className="badge badge-cyan" style={{ fontSize:11 }}>{t}</span>)}
          </div>
        )}
      </div>

      {!result && !building && (
        <EmptyState icon="⚡" title="Configure your team above" subtitle="Select a hackathon and click Build — the AI will pick the best complementary members from the platform" />
      )}

      {result && (
        <div className="anim-fade-in">
          {/* Summary */}
          <div style={{ display:'flex', gap:14, marginBottom:24 }}>
            {[
              { label:'Team Members', value: result.team.length + 1, color:'#00c8ff', icon:'◈' },
              { label:'Skill Coverage', value:`${coveredPct}%`, color:'#00ffaa', icon:'✦' },
              { label:'Combined Skills', value: result.coveredSkills.length, color:'#b47aff', icon:'◉' },
            ].map(s => (
              <div key={s.label} className="glass" style={{ flex:1, borderRadius:14, padding:'16px 20px', textAlign:'center' }}>
                <div style={{ fontSize:24, marginBottom:6 }}>{s.icon}</div>
                <div style={{ fontSize:26, fontWeight:900, color:s.color }}>{s.value}</div>
                <div style={{ fontSize:12, color:'var(--muted)', marginTop:4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* You + recommended members */}
          <h3 style={{ fontWeight:700, fontSize:14, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:14 }}>Recommended Team</h3>

          {/* You */}
          <div className="glass" style={{ borderRadius:16, padding:'18px 20px', marginBottom:12, borderLeft:'3px solid #ffd700' }}>
            <div style={{ display:'flex', alignItems:'center', gap:14 }}>
              <Avatar name={user?.name} size="md" index={0} />
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:15 }}>{user?.name} <span style={{ fontSize:12, color:'#ffd700', marginLeft:6 }}>👑 You (Team Leader)</span></div>
                <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginTop:8 }}>
                  {user?.skills?.slice(0,6).map(s => <SkillTag key={s} skill={s} />)}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:24 }}>
            {result.team.map((m, i) => <TeamMemberCard key={m._id} member={m} index={i+1} />)}
          </div>

          {/* Invite all button */}
          {myTeams.length > 0 && (
            <div className="glass" style={{ borderRadius:16, padding:'18px 22px' }}>
              <div style={{ fontWeight:700, fontSize:14, marginBottom:14 }}>📩 Invite all recommended members</div>
              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                {myTeams.map(t => (
                  <div key={t._id}>
                    <div style={{ fontSize:12, color:'var(--muted)', marginBottom:8 }}>To team: <strong>{t.name}</strong></div>
                    <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                      {result.team.map(m => {
                        const key = `${m._id}_${t._id}`;
                        const sent = inviteSent[key];
                        return (
                          <button key={m._id} onClick={() => !sent && handleInvite(m._id, t._id)}
                            style={{ padding:'6px 14px', borderRadius:10, border:`1px solid ${sent?'rgba(0,255,170,0.4)':'rgba(0,200,255,0.3)'}`, background: sent?'rgba(0,255,170,0.1)':'rgba(0,200,255,0.08)', color: sent?'var(--green)':'var(--accent)', cursor: sent?'default':'pointer', fontSize:12, fontFamily:'Outfit', fontWeight:600, transition:'all 0.2s' }}>
                            {sent ? `✓ ${m.name.split(' ')[0]}` : `Invite ${m.name.split(' ')[0]}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}