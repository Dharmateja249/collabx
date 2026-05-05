import { useEffect, useState } from 'react';
import { teamService } from '../services';
import { Spinner, PageHeader } from '../components/common';
import { useAuth } from '../context/AuthContext';

const IDEAS_DB = [
  { title:'AI Resume Builder', desc:'Use NLP to parse job descriptions and auto-tailor resumes for each application with skill gap analysis.', tags:['AI','NLP','Career'], needs:['python','ai','ml','nlp','react'], difficulty:'Medium', impact:'High' },
  { title:'Real-time Code Collaboration', desc:'VS Code-like browser IDE with live cursors, voice chat, and AI code suggestions for remote pair programming.', tags:['Real-time','WebRTC','IDE'], needs:['react','socket','node','javascript'], difficulty:'Hard', impact:'High' },
  { title:'Smart Campus Navigator', desc:'AR-based indoor navigation for college campuses with class schedule integration and crowd density heatmaps.', tags:['AR','Maps','IoT'], needs:['react native','ar','maps','iot'], difficulty:'Hard', impact:'Medium' },
  { title:'Peer Skill Exchange', desc:'Platform where students trade skills — teach Python, learn Guitar. Built-in scheduling and rating system.', tags:['Education','Community'], needs:['react','node','mongodb'], difficulty:'Easy', impact:'High' },
  { title:'Mental Health Tracker', desc:'Daily mood journaling with AI pattern detection, anonymous peer support circles, and therapist matching.', tags:['Healthcare','AI','Community'], needs:['react','python','ai','mongodb'], difficulty:'Medium', impact:'High' },
  { title:'Decentralized Voting System', desc:'Blockchain-based transparent voting for college elections with biometric verification and real-time tallying.', tags:['Blockchain','Web3','Security'], needs:['web3','solidity','blockchain','react'], difficulty:'Hard', impact:'Medium' },
  { title:'Food Waste Reducer', desc:'App connecting college canteens with students for discounted end-of-day meals, reducing food waste by 60%.', tags:['Sustainability','Food'], needs:['react','node','maps'], difficulty:'Easy', impact:'High' },
  { title:'Smart Study Planner', desc:'AI that builds personalized study schedules based on syllabus, past performance, and learning style.', tags:['AI','Education'], needs:['python','ai','react','ml'], difficulty:'Medium', impact:'High' },
  { title:'Freelance Marketplace for Students', desc:'Platform where students post micro-projects and other students bid. Escrow payments, portfolio building.', tags:['Marketplace','Finance'], needs:['react','node','mongodb','stripe'], difficulty:'Medium', impact:'High' },
  { title:'IoT Campus Energy Monitor', desc:'Real-time energy consumption dashboard for college buildings with anomaly detection and conservation tips.', tags:['IoT','Sustainability'], needs:['iot','python','react','arduino'], difficulty:'Hard', impact:'Medium' },
  { title:'Sign Language Translator', desc:'Real-time sign language to text/speech using computer vision and ML, making content accessible.', tags:['AI','Accessibility','CV'], needs:['python','opencv','ml','tensorflow'], difficulty:'Hard', impact:'High' },
  { title:'Hackathon Team Finder', desc:'Smart matchmaking for hackathon teams with skill-based compatibility scores and project preference matching.', tags:['Community','AI'], needs:['react','node','mongodb','socket'], difficulty:'Medium', impact:'High' },
  { title:'Local Business Booster', desc:'Hyperlocal discovery app for small businesses with loyalty rewards, community reviews, and digital menus.', tags:['Local','Community'], needs:['react native','maps','node'], difficulty:'Easy', impact:'Medium' },
  { title:'Emergency Response Network', desc:'Crowdsourced emergency response app connecting first responders with civilians, with real-time coordination.', tags:['Safety','Real-time','Maps'], needs:['react','socket','maps','node'], difficulty:'Hard', impact:'High' },
  { title:'Personal Finance Coach', desc:'AI-powered budgeting assistant that analyzes spending patterns and gives personalized savings recommendations.', tags:['FinTech','AI'], needs:['python','ai','react','finance'], difficulty:'Medium', impact:'High' },
];

const SKILL_MAP = {
  react:['react','reactjs','frontend','javascript','js','jsx'],
  node:['node','nodejs','backend','express','expressjs'],
  python:['python','py','flask','django','fastapi'],
  mongodb:['mongodb','mongo','database','db','nosql'],
  socket:['socket','socketio','websocket','realtime','real-time'],
  ai:['ai','artificial intelligence','machine learning','deep learning','ml','nlp'],
  ml:['ml','machine learning','tensorflow','pytorch','keras','scikit'],
  python:['python','py'],
  web3:['web3','blockchain','solidity','ethereum','crypto'],
  maps:['maps','geolocation','location','gps'],
  iot:['iot','arduino','raspberry','embedded','sensors'],
  opencv:['opencv','computer vision','cv','image processing'],
};

function scoreIdea(idea, teamSkills) {
  const normalized = teamSkills.map(s => s.toLowerCase());
  let matches = 0;
  idea.needs.forEach(need => {
    const aliases = SKILL_MAP[need] || [need];
    if (normalized.some(s => aliases.some(a => s.includes(a) || a.includes(s)))) matches++;
  });
  return Math.round((matches / idea.needs.length) * 100);
}

const DIFFICULTY_COLORS = { Easy:'#00ffaa', Medium:'#00c8ff', Hard:'#ff8c42' };
const IMPACT_COLORS = { High:'#00ffaa', Medium:'#00c8ff', Low:'#4a6080' };

export default function IdeaGenerator() {
  const { user } = useAuth();
  const [myTeams, setMyTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamSkills, setTeamSkills] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    teamService.getAll()
      .then(res => {
        const mine = res.data.filter(t => t.members?.some(m => m._id === user?._id));
        setMyTeams(mine);
        if (mine.length > 0) { setSelectedTeam(mine[0]); }
      })
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!selectedTeam) return;
    const allSkills = [];
    selectedTeam.members?.forEach(m => { if (m.skills) allSkills.push(...m.skills); });
    setTeamSkills([...new Set(allSkills)]);
    setIdeas([]);
  }, [selectedTeam]);

  const generateIdeas = () => {
    setGenerating(true);
    setTimeout(() => {
      const scored = IDEAS_DB.map(idea => ({ ...idea, score: scoreIdea(idea, teamSkills) }))
        .sort((a, b) => b.score - a.score);
      setIdeas(scored);
      setGenerating(false);
    }, 1800);
  };

  const toggleSave = (title) => setSaved(s => s.includes(title) ? s.filter(t => t !== title) : [...s, title]);

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1000 }}>
      <PageHeader title="AI Idea Generator" subtitle="Get project ideas tailored to your team's combined skills" />

      {myTeams.length === 0 ? (
        <div className="glass" style={{ borderRadius:20, padding:48, textAlign:'center', color:'var(--muted)' }}>
          <div style={{ fontSize:40, marginBottom:16 }}>💡</div>
          <div style={{ fontWeight:700, fontSize:16, color:'var(--text)', marginBottom:8 }}>No teams yet</div>
          <div>Join or create a team first to generate ideas based on your combined skills.</div>
        </div>
      ) : (
        <>
          {/* Team selector */}
          <div className="glass anim-fade-up" style={{ borderRadius:16, padding:'20px 24px', marginBottom:24 }}>
            <div style={{ fontSize:12, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:12 }}>Select Your Team</div>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:16 }}>
              {myTeams.map(t => (
                <button key={t._id} onClick={() => setSelectedTeam(t)}
                  style={{ padding:'9px 18px', borderRadius:10, border:`1px solid ${selectedTeam?._id===t._id?'rgba(0,200,255,0.4)':'var(--border2)'}`, background: selectedTeam?._id===t._id?'rgba(0,200,255,0.1)':'transparent', color: selectedTeam?._id===t._id?'var(--accent)':'var(--muted)', cursor:'pointer', fontFamily:'Outfit', fontWeight:600, fontSize:13, transition:'all 0.2s' }}>
                  {t.name}
                </button>
              ))}
            </div>

            {/* Combined skills */}
            {teamSkills.length > 0 && (
              <div>
                <div style={{ fontSize:12, color:'var(--muted)', marginBottom:8 }}>Combined team skills ({teamSkills.length}):</div>
                <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                  {teamSkills.map(s => <span key={s} style={{ fontFamily:'JetBrains Mono', fontSize:11, background:'rgba(0,200,255,0.07)', border:'1px solid rgba(0,200,255,0.2)', color:'#00c8ff', padding:'3px 10px', borderRadius:6 }}>{s}</span>)}
                </div>
              </div>
            )}

            {teamSkills.length === 0 && (
              <div style={{ fontSize:13, color:'var(--orange)', background:'rgba(255,140,66,0.08)', border:'1px solid rgba(255,140,66,0.2)', borderRadius:10, padding:'12px 16px' }}>
                ⚠️ Team members need to add skills to their profiles for better idea matching.
              </div>
            )}

            <button onClick={generateIdeas} disabled={generating} className="btn-primary" style={{ marginTop:16, padding:'12px 32px', fontSize:15 }}>
              {generating ? (
                <span style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <span style={{ display:'inline-block', width:14, height:14, borderRadius:'50%', border:'2px solid rgba(4,7,15,0.3)', borderTopColor:'#04070f', animation:'spin-slow 0.8s linear infinite' }} />
                  Analyzing team skills…
                </span>
              ) : '⚡ Generate Project Ideas'}
            </button>
          </div>

          {/* Generated ideas */}
          {ideas.length > 0 && (
            <div>
              <div className="anim-fade-up" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <h2 style={{ fontSize:15, fontWeight:700 }}>🎯 {ideas.length} Ideas ranked by skill match</h2>
                {saved.length > 0 && <span className="badge badge-green">♥ {saved.length} saved</span>}
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {ideas.map((idea, i) => (
                  <div key={idea.title} className={`glass anim-fade-up d${Math.min(i+1,6)}`} style={{ borderRadius:18, padding:'20px 24px', borderLeft:`3px solid ${idea.score>=60?'#00ffaa':idea.score>=30?'#00c8ff':'#4a6080'}` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8, flexWrap:'wrap' }}>
                          <span style={{ fontWeight:800, fontSize:16 }}>{idea.title}</span>
                          <span style={{ fontSize:10, padding:'2px 8px', borderRadius:100, background:`${DIFFICULTY_COLORS[idea.difficulty]}18`, border:`1px solid ${DIFFICULTY_COLORS[idea.difficulty]}44`, color:DIFFICULTY_COLORS[idea.difficulty] }}>{idea.difficulty}</span>
                          <span style={{ fontSize:10, padding:'2px 8px', borderRadius:100, background:`${IMPACT_COLORS[idea.impact]}18`, border:`1px solid ${IMPACT_COLORS[idea.impact]}44`, color:IMPACT_COLORS[idea.impact] }}>Impact: {idea.impact}</span>
                        </div>
                        <p style={{ fontSize:13, color:'rgba(232,240,254,0.7)', lineHeight:1.6, marginBottom:12 }}>{idea.desc}</p>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 }}>
                          {idea.tags.map(t => <span key={t} className="badge badge-purple" style={{ fontSize:10 }}>{t}</span>)}
                        </div>
                        <div style={{ fontSize:12, color:'var(--muted)' }}>
                          Suggested stack: {idea.needs.join(', ')}
                        </div>
                      </div>
                      <div style={{ flexShrink:0, display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
                        <div style={{ textAlign:'center', padding:'10px 16px', borderRadius:14, background: idea.score>=60?'rgba(0,255,170,0.1)':idea.score>=30?'rgba(0,200,255,0.1)':'rgba(74,96,128,0.1)', border:`1px solid ${idea.score>=60?'rgba(0,255,170,0.3)':idea.score>=30?'rgba(0,200,255,0.3)':'rgba(74,96,128,0.3)'}` }}>
                          <div style={{ fontSize:24, fontWeight:900, color: idea.score>=60?'#00ffaa':idea.score>=30?'#00c8ff':'#4a6080', lineHeight:1 }}>{idea.score}%</div>
                          <div style={{ fontSize:9, color:'var(--muted)', marginTop:3 }}>SKILL MATCH</div>
                        </div>
                        <button onClick={() => toggleSave(idea.title)}
                          style={{ padding:'6px 14px', borderRadius:10, border:`1px solid ${saved.includes(idea.title)?'rgba(255,79,154,0.4)':'var(--border2)'}`, background: saved.includes(idea.title)?'rgba(255,79,154,0.1)':'transparent', color: saved.includes(idea.title)?'#ff4f9a':'var(--muted)', cursor:'pointer', fontSize:12, fontFamily:'Outfit', transition:'all 0.2s' }}>
                          {saved.includes(idea.title) ? '♥ Saved' : '♡ Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
