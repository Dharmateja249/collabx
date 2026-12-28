import Icon from '../../components/common/Icon';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { teamService, hackathonService } from '../../services';
import { SkillTag, Spinner, Alert, EmptyState, PageHeader } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function Teams() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams]       = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [requested, setRequested] = useState(new Set()); // track sent requests
  const [search, setSearch]     = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([teamService.getAll(), hackathonService.getAll()])
      .then(([tRes, hRes]) => { setTeams(tRes.data); setHackathons(hRes.data); })
      .catch(() => setError('Failed to load teams'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleJoinRequest = async (teamId, e) => {
    e.stopPropagation();
    if (requested.has(teamId)) return;
    try {
      await teamService.requestToJoin(teamId, 'I would love to join!');
      setRequested(s => new Set([...s, teamId]));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send request');
    }
  };

  const filtered = teams.filter(t =>
    !search || t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.hackathonId?.title?.toLowerCase().includes(search.toLowerCase()) ||
    t.requiredSkills?.some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1100 }}>
      <PageHeader title="Teams" subtitle="Browse and join teams for upcoming hackathons"
        action={<button className="btn-primary" onClick={() => setShowCreate(v => !v)}>+ Create Team</button>} />

      <Alert type="error" message={error} />

      <section className="cx-directory-banner"><div><div className="cx-overline">BUILD WITH THE RIGHT PEOPLE</div><h2>Better ideas. Stronger teams.</h2><p>Discover teams recruiting your skills or start one of your own.</p></div><div className="cx-directory-count"><Icon name="users" size={24}/><strong>{teams.length}</strong><small>Teams in directory</small></div></section>
      {/* Search */}
      <div className="search-bar anim-fade-up" style={{ marginBottom:20 }}>
        <Icon name="search" size={18}/>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search teams, hackathons, or skills..." />
        {search && <button onClick={()=>setSearch('')} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer' }}>✕</button>}
      </div>

      {showCreate && <CreateTeamForm hackathons={hackathons} onClose={() => setShowCreate(false)} onCreated={load} />}

      {filtered.length === 0
        ? <EmptyState icon="◈" title="No teams found" subtitle="Create a team or adjust your search" action={<button className="btn-primary" onClick={() => setShowCreate(true)}>Create Team</button>} />
        : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,310px),1fr))', gap:16 }}>
            {filtered.map((t, i) => {
              const isMember  = t.members?.some(m => m._id === user?._id);
              const isLeader  = t.leader?._id === user?._id;
              const hasPending = t.joinRequests?.some(r => r.user === user?._id && r.status === 'pending');
              const hasRequested = requested.has(t._id) || hasPending;
              const COLORS = ['#a79aff','#69b7a4','#88a9ea','#e2ad79','#cba0e1'];
              const color = COLORS[i % COLORS.length];

              return (
                <div key={t._id} className={`glass cx-discovery-card anim-fade-up d${Math.min(i+1,6)}`}
                  
                  style={{ borderRadius:18, padding:22, position:'relative', overflow:'hidden' }}>
                  <div style={{ position:'absolute', top:-20, right:-20, width:80, height:80, borderRadius:'50%', background:color, opacity:0.06 }} />

                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                    <div>
                      <div className="cx-team-emblem" style={{marginBottom:12}}><Icon name="users" size={21}/></div><h3 className="cx-discovery-title"><button onClick={()=>navigate('/teams/'+t._id)}>{t.name}</button></h3>
                      <div style={{ fontSize:12, color:'var(--muted)' }}>⚡ {t.hackathonId?.title || 'No hackathon'}</div>
                    </div>
                    <div style={{ display:'flex', gap:6, flexDirection:'column', alignItems:'flex-end' }}>
                      <span className={`badge ${t.isOpen ? 'badge-green' : 'badge-muted'}`}>{t.isOpen ? 'Recruiting' : 'Full'}</span>
                      {(isMember || isLeader) && <span className="badge badge-cyan">◈ Member</span>}
                    </div>
                  </div>

                  {t.description&&<p className="cx-team-description">{t.description}</p>}
                  {/* Members bar */}
                  <div style={{ marginBottom:12 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--muted)', marginBottom:5 }}>
                      <span>Members</span>
                      <span>{t.members?.length || 0} / {t.hackathonId?.teamSize?.max || 5}</span>
                    </div>
                    <div style={{ height:4, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
                      <div style={{ height:'100%', borderRadius:99, background:`linear-gradient(90deg,${color},${color}99)`, width:`${Math.min(100,((t.members?.length||0)/(t.hackathonId?.teamSize?.max||5))*100)}%`, transition:'width 0.6s' }} />
                    </div>
                  </div>

                  {/* Required skills */}
                  {t.requiredSkills?.length > 0 && (
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:14 }}>
                      {t.requiredSkills.map(s => <SkillTag key={s} skill={s} />)}
                    </div>
                  )}

                  {/* Action button */}
                  {!isMember && !isLeader && t.isOpen && (
                    <button
                      onClick={e => handleJoinRequest(t._id, e)}
                      style={{ padding:'8px 18px', borderRadius:10, border:`1px solid ${hasRequested?'rgba(255,140,66,0.4)':'rgba(0,200,255,0.3)'}`, background:hasRequested?'rgba(255,140,66,0.1)':'rgba(0,200,255,0.08)', color:hasRequested?'#ff8c42':'var(--accent)', fontSize:13, fontFamily:'Outfit', cursor:hasRequested?'default':'pointer', fontWeight:600, transition:'all 0.2s' }}>
                      {hasRequested ? '⏳ Requested to Join' : '+ Request to Join'}
                    </button>
                  )}
                  {(isMember || isLeader) && (
                    <button className="btn-ghost" onClick={()=>navigate('/teams/'+t._id)}>
                      ◈ View Team →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )
      }
    </div>
  );
}

function CreateTeamForm({ hackathons, onClose, onCreated }) {
  const [form, setForm] = useState({ name:'', hackathonId:'', requiredSkills:'', description:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      await teamService.create({ ...form, requiredSkills: form.requiredSkills.split(',').map(s=>s.trim()).filter(Boolean) });
      onCreated(); onClose();
    } catch(err) { setError(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="glass anim-fade-in" style={{ borderRadius:20, padding:28, marginBottom:24 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <h3 style={{ fontWeight:700, fontSize:18 }}>Create Team</h3>
        <button onClick={onClose} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:18 }}>✕</button>
      </div>
      {error && <div style={{ background:'rgba(255,90,90,0.08)', border:'1px solid rgba(255,90,90,0.25)', color:'#ff7a7a', borderRadius:10, padding:'12px 16px', fontSize:13, marginBottom:14 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:16 }}>
          {[
            { label:'Team Name', name:'name', placeholder:'BYTE BUILDERS', col:2 },
            { label:'Description', name:'description', placeholder:'What will your team build?', col:2, textarea:true },
            { label:'Required Skills (comma-separated)', name:'requiredSkills', placeholder:'React, Node.js, ML', col:2 },
          ].map(f => (
            <div key={f.name} style={{ gridColumn:`span ${f.col}` }}>
              <label style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>{f.label}</label>
              {f.textarea
                ? <textarea name={f.name} value={form[f.name]} onChange={handle} placeholder={f.placeholder} rows={2} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none', resize:'none' }} />
                : <input name={f.name} value={form[f.name]} onChange={handle} placeholder={f.placeholder} className="input-field" required={f.name==='name'} />
              }
            </div>
          ))}
          <div style={{ gridColumn:'span 2' }}>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Hackathon</label>
            <select name="hackathonId" value={form.hackathonId} onChange={handle} className="input-field" required>
              <option value="">Select hackathon...</option>
              {hackathons.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>{loading?'Creating…':'Create Team'}</button>
        </div>
      </form>
    </div>
  );
}
