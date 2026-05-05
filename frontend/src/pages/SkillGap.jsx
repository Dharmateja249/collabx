import { useEffect, useState } from 'react';
import { hackathonService, teamService, userService } from '../services';
import { Avatar, Spinner, PageHeader, EmptyState } from '../components/common';
import { useAuth } from '../context/AuthContext';

// Skills needed per theme
const THEME_SKILLS = {
  ai:         ['Python','TensorFlow','PyTorch','NLP','Computer Vision','Scikit-learn','ML','Data Science'],
  ml:         ['Python','TensorFlow','PyTorch','Scikit-learn','Pandas','NumPy','ML'],
  web:        ['React','Node.js','HTML','CSS','JavaScript','MongoDB','Express.js'],
  mobile:     ['React Native','Flutter','Swift','Kotlin','Firebase','Android','iOS'],
  blockchain: ['Solidity','Web3.js','Ethereum','Smart Contracts','Hardhat','Truffle'],
  web3:       ['Solidity','Web3.js','Ethereum','Smart Contracts','Metamask','IPFS'],
  iot:        ['Arduino','Raspberry Pi','C++','Python','MQTT','Embedded Systems','Sensors'],
  cloud:      ['AWS','GCP','Azure','Docker','Kubernetes','CI/CD','DevOps'],
  security:   ['Cryptography','Penetration Testing','Network Security','Python','Cybersecurity'],
  fintech:    ['Python','React','Node.js','Stripe','Blockchain','Data Analysis','SQL'],
  healthtech: ['Python','ML','React','Node.js','HL7','FHIR','Data Science'],
  climate:    ['Python','Data Science','IoT','React','GIS','APIs'],
  gaming:     ['Unity','C#','Unreal Engine','WebGL','Three.js','Game Design'],
  ar:         ['Unity','ARKit','ARCore','Three.js','WebXR','C#'],
};

function getSkillsForTheme(theme) {
  const key = Object.keys(THEME_SKILLS).find(k => theme.toLowerCase().includes(k));
  return key ? THEME_SKILLS[key] : ['JavaScript','Python','React','Node.js','MongoDB'];
}

function GapBar({ skill, covered, suggestedUsers, onInvite, inviteSent, myTeams }) {
  const [showUsers, setShowUsers] = useState(false);
  return (
    <div style={{ background: covered?'rgba(0,255,170,0.04)':'rgba(255,79,80,0.04)', border:`1px solid ${covered?'rgba(0,255,170,0.2)':'rgba(255,79,80,0.2)'}`, borderRadius:12, padding:'14px 18px', marginBottom:10 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:10, height:10, borderRadius:'50%', background: covered?'#00ffaa':'#ff5a5a', boxShadow:`0 0 8px ${covered?'#00ffaa':'#ff5a5a'}` }} />
          <span style={{ fontFamily:'JetBrains Mono', fontSize:13, fontWeight:600 }}>{skill}</span>
          <span style={{ fontSize:11, padding:'2px 8px', borderRadius:100, background: covered?'rgba(0,255,170,0.1)':'rgba(255,90,90,0.1)', color: covered?'#00ffaa':'#ff7a7a', border:`1px solid ${covered?'rgba(0,255,170,0.25)':'rgba(255,90,90,0.25)'}` }}>
            {covered ? '✓ Covered' : '✗ Missing'}
          </span>
        </div>
        {!covered && suggestedUsers.length > 0 && (
          <button onClick={() => setShowUsers(v=>!v)}
            style={{ fontSize:12, color:'var(--accent)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>
            {showUsers ? 'Hide' : `${suggestedUsers.length} can fill this →`}
          </button>
        )}
      </div>
      {showUsers && !covered && (
        <div style={{ marginTop:12, display:'flex', flexDirection:'column', gap:8 }}>
          {suggestedUsers.slice(0,3).map((u, i) => (
            <div key={u._id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', background:'rgba(0,200,255,0.04)', border:'1px solid rgba(0,200,255,0.15)', borderRadius:10 }}>
              <Avatar name={u.name} size="sm" index={i} />
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:600, fontSize:13 }}>{u.name}</div>
                <div style={{ fontSize:11, color:'var(--muted)' }}>{u.college||'Student'}</div>
              </div>
              <div style={{ display:'flex', gap:6 }}>
                {myTeams.map(t => {
                  const key = `${u._id}_${t._id}`;
                  const sent = inviteSent[key];
                  return (
                    <button key={t._id} onClick={() => !sent && onInvite(u._id, t._id)}
                      style={{ padding:'5px 12px', borderRadius:8, border:`1px solid ${sent?'rgba(0,255,170,0.4)':'rgba(0,200,255,0.3)'}`, background: sent?'rgba(0,255,170,0.1)':'rgba(0,200,255,0.08)', color: sent?'var(--green)':'var(--accent)', fontSize:11, fontFamily:'Outfit', cursor: sent?'default':'pointer', fontWeight:600, transition:'all 0.2s' }}>
                      {sent ? '✓ Invited' : `Invite to ${t.name}`}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SkillGap() {
  const { user } = useAuth();
  const [hackathons, setHackathons] = useState([]);
  const [myTeams, setMyTeams]       = useState([]);
  const [allUsers, setAllUsers]     = useState([]);
  const [selected, setSelected]     = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [analysis, setAnalysis]     = useState(null);
  const [loading, setLoading]       = useState(true);
  const [inviteSent, setInviteSent] = useState({});

  useEffect(() => {
    Promise.all([hackathonService.getAll(), teamService.getAll(), userService.getAll()])
      .then(([hRes, tRes, uRes]) => {
        setHackathons(hRes.data);
        const mine = tRes.data.filter(t => t.members?.some(m => m._id === user?._id));
        setMyTeams(mine);
        setAllUsers(uRes.data.filter(u => u._id !== user?._id));
        if (hRes.data.length > 0) setSelected(hRes.data[0]);
        if (mine.length > 0) setSelectedTeam(mine[0]);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const analyze = () => {
    if (!selected) return;
    const themes = selected.themes || [];
    const neededSkills = [...new Set(themes.flatMap(t => getSkillsForTheme(t)))];
    const teamMembers = selectedTeam ? [...(selectedTeam.members || []), { skills: user?.skills }] : [{ skills: user?.skills }];
    const teamSkills = new Set(teamMembers.flatMap(m => (m.skills || []).map(s => s.toLowerCase())));

    const gaps = neededSkills.map(skill => {
      const covered = [...teamSkills].some(s => s.includes(skill.toLowerCase()) || skill.toLowerCase().includes(s));
      const suggestedUsers = covered ? [] : allUsers.filter(u => u.skills?.some(s => s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase())));
      return { skill, covered, suggestedUsers };
    });

    const coveredCount = gaps.filter(g => g.covered).length;
    setAnalysis({ gaps, coveredCount, total: gaps.length, themes, neededSkills });
  };

  const handleInvite = async (userId, teamId) => {
    try {
      await teamService.invite(teamId, userId);
      setInviteSent(s => ({ ...s, [`${userId}_${teamId}`]: true }));
    } catch(e) { alert(e.response?.data?.message || 'Could not invite'); }
  };

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  const coveragePct = analysis ? Math.round((analysis.coveredCount / analysis.total) * 100) : 0;

  return (
    <div style={{ padding:'36px 40px', maxWidth:900 }}>
      <PageHeader title="Skill Gap Detector" subtitle="Find what skills your team is missing for a hackathon" />

      {/* Config */}
      <div className="glass anim-fade-up" style={{ borderRadius:18, padding:'24px 28px', marginBottom:24 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:16, alignItems:'end' }}>
          <div>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:8 }}>Hackathon</label>
            <select value={selected?._id||''} onChange={e=>setSelected(hackathons.find(h=>h._id===e.target.value))}
              style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
              {hackathons.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:8 }}>Your Team (optional)</label>
            <select value={selectedTeam?._id||''} onChange={e=>setSelectedTeam(myTeams.find(t=>t._id===e.target.value)||null)}
              style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
              <option value="">Just my skills</option>
              {myTeams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
          </div>
          <button onClick={analyze} disabled={!selected} className="btn-primary" style={{ padding:'11px 28px', fontSize:14 }}>🔍 Analyze</button>
        </div>
      </div>

      {!analysis && <EmptyState icon="🔍" title="Select a hackathon and analyze" subtitle="We'll check your team's skills against what the hackathon themes require" />}

      {analysis && (
        <div className="anim-fade-in">
          {/* Score */}
          <div style={{ display:'flex', gap:14, marginBottom:24 }}>
            {[
              { label:'Skills Covered', value:`${analysis.coveredCount}/${analysis.total}`, color:'#00ffaa', icon:'✓' },
              { label:'Coverage', value:`${coveragePct}%`, color: coveragePct>=70?'#00ffaa':coveragePct>=40?'#00c8ff':'#ff5a5a', icon:'◉' },
              { label:'Skills Missing', value: analysis.total - analysis.coveredCount, color:'#ff5a5a', icon:'✗' },
            ].map(s => (
              <div key={s.label} className="glass" style={{ flex:1, borderRadius:14, padding:'16px 20px', textAlign:'center' }}>
                <div style={{ fontSize:28, marginBottom:6 }}>{s.icon}</div>
                <div style={{ fontSize:26, fontWeight:900, color:s.color }}>{s.value}</div>
                <div style={{ fontSize:12, color:'var(--muted)', marginTop:4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Coverage bar */}
          <div className="glass" style={{ borderRadius:14, padding:'16px 22px', marginBottom:20 }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
              <span style={{ fontSize:13, fontWeight:600 }}>Overall Skill Coverage</span>
              <span style={{ fontSize:13, fontWeight:700, color: coveragePct>=70?'#00ffaa':coveragePct>=40?'#00c8ff':'#ff5a5a' }}>{coveragePct}%</span>
            </div>
            <div style={{ height:8, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${coveragePct}%`, background:`linear-gradient(90deg,${coveragePct>=70?'#00ffaa':coveragePct>=40?'#00c8ff':'#ff5a5a'},${coveragePct>=70?'#00c8ff':'#b47aff'})`, borderRadius:99, transition:'width 0.8s ease' }} />
            </div>
            <div style={{ fontSize:12, color:'var(--muted)', marginTop:8 }}>Themes: {analysis.themes.join(', ')}</div>
          </div>

          {/* Skill gaps */}
          <h3 style={{ fontWeight:700, fontSize:14, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:14 }}>Skill Analysis</h3>
          {analysis.gaps.map(g => (
            <GapBar key={g.skill} skill={g.skill} covered={g.covered} suggestedUsers={g.suggestedUsers} onInvite={handleInvite} inviteSent={inviteSent} myTeams={myTeams} />
          ))}
        </div>
      )}
    </div>
  );
}
