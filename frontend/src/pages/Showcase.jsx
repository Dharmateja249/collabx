import Icon from '../components/common/Icon';
import { useEffect, useState } from 'react';
import { projectService, teamService } from '../services';
import { Avatar, Spinner, Alert, EmptyState, PageHeader, Badge } from '../components/common';
import { useAuth } from '../context/AuthContext';

const TECH_COLORS = { React:'#61dafb', 'Node.js':'#68a063', MongoDB:'#4db33d', Python:'#ffd43b', 'Next.js':'#ffffff', Firebase:'#ffca28', Flutter:'#54c5f8', Vue:'#42b883', Django:'#092e20', 'Express.js':'#68a063' };

function ProjectCard({ project, onLike, onRemove, myId }) {
  const liked = project.likes?.includes(myId);
  const colors = ['#a79aff','#69b7a4','#88a9ea','#e2ad79','#cba0e1'];
  const color = colors[project.title?.charCodeAt(0) % colors.length];

  return (
    <div className="glass cx-showcase-card" style={{ borderRadius:20, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      {/* Banner */}
      <div className="cx-project-cover" style={{'--project-color':color}}><div className="cx-project-cover-grid"/><span><Icon name="cube" size={35}/></span><small>PROJECT SHOWCASE</small></div>
      <div style={{ padding:'20px 22px', flex:1, display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
          <h3 style={{ fontWeight:800, fontSize:17, letterSpacing:'-0.01em', flex:1 }}>{project.title}</h3>
          <div style={{ display:'flex', gap:6, alignItems:'center', marginLeft:12, flexShrink:0 }}>
            <span className="cx-inline-icon" style={{fontSize:12,color:'var(--muted)'}}><Icon name="eye" size={14}/> {project.views||0}</span>
            <button aria-label={liked?'Unlike project':'Like project'} aria-pressed={Boolean(liked)} onClick={() => onLike(project._id)} style={{ display:'flex', alignItems:'center', gap:4, padding:'5px 12px', borderRadius:8, border:`1px solid ${liked?'rgba(255,79,154,0.4)':'var(--border2)'}`, background: liked?'rgba(255,79,154,0.1)':'transparent', color: liked?'#ff4f9a':'var(--muted)', cursor:'pointer', fontSize:13, fontFamily:'Outfit', transition:'all 0.2s' }}>
              {liked ? '♥' : '♡'} {project.likes?.length || 0}
            </button>
          </div>
        </div>
        <p style={{ fontSize:13, color:'var(--muted)', lineHeight:1.6, marginBottom:14, flex:1 }}>{project.description}</p>

        {/* Tech stack */}
        {project.techStack?.length > 0 && (
          <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:14 }}>
            {project.techStack.map(t => (
              <span key={t} style={{ fontFamily:'JetBrains Mono', fontSize:10, padding:'3px 8px', borderRadius:6, background:`rgba(${TECH_COLORS[t]?'0,200,255':'180,122,255'},0.08)`, border:`1px solid rgba(${TECH_COLORS[t]?'0,200,255':'180,122,255'},0.2)`, color: TECH_COLORS[t] || '#b47aff' }}>{t}</span>
            ))}
          </div>
        )}

        {/* Team + hackathon */}
        <div style={{ fontSize:12, color:'var(--muted)', marginBottom:14, display:'flex', gap:12, flexWrap:'wrap' }}>
          {project.team?.name && <span>◈ {project.team.name}</span>}
          {project.hackathon?.title && <span>⚡ {project.hackathon.title}</span>}
          <span>by {project.createdBy?.name}</span>
        </div>

        {project.createdBy?._id===myId&&<button className="btn-ghost" style={{alignSelf:'flex-start',marginBottom:10}} onClick={()=>onRemove(project._id)}>Delete project</button>}
        {/* Links */}
        <div style={{ display:'flex', gap:8 }}>
          {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer" style={{ flex:1, textAlign:'center', padding:'8px', borderRadius:10, border:'1px solid var(--border2)', color:'var(--muted)', fontSize:12, textDecoration:'none', transition:'all 0.2s' }} onMouseEnter={e=>e.target.style.borderColor='var(--accent)'} onMouseLeave={e=>e.target.style.borderColor='var(--border2)'}>GitHub ↗</a>}
          {project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noreferrer" style={{ flex:1, textAlign:'center', padding:'8px', borderRadius:10, background:'linear-gradient(135deg,#00c8ff,#0077ff)', color:'#04070f', fontSize:12, fontWeight:700, textDecoration:'none' }}>Live Demo →</a>}
        </div>
      </div>
    </div>
  );
}

function PublishModal({ myTeams, onClose, onPublished }) {
  const [form, setForm] = useState({ title:'', description:'', techStack:'', githubUrl:'', demoUrl:'', tags:'', teamId:'', hackathonId:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const payload = { ...form, techStack: form.techStack.split(',').map(t=>t.trim()).filter(Boolean), tags: form.tags.split(',').map(t=>t.trim()).filter(Boolean) };
      await projectService.create(payload);
      onPublished();
      onClose();
    } catch(err) { setError(err.response?.data?.message || 'Failed to publish'); }
    finally { setLoading(false); }
  };

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(4,7,15,0.85)', backdropFilter:'blur(8px)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div onClick={e=>e.stopPropagation()} className="glass anim-pop" style={{ width:'100%', maxWidth:580, borderRadius:24, overflow:'hidden', maxHeight:'90vh', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'24px 28px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h3 style={{ fontWeight:800, fontSize:20 }}>🚀 Publish Project</h3>
          <button onClick={onClose} style={{ width:32, height:32, borderRadius:8, border:'1px solid var(--border2)', background:'transparent', color:'var(--muted)', cursor:'pointer', fontSize:14 }}>✕</button>
        </div>
        <div style={{ overflowY:'auto', padding:'24px 28px' }}>
          {error && <div style={{ background:'rgba(255,90,90,0.08)', border:'1px solid rgba(255,90,90,0.25)', color:'#ff7a7a', borderRadius:10, padding:'12px 16px', fontSize:13, marginBottom:16 }}>{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              {[
                { label:'Project Title', name:'title', placeholder:'CollabX — Hackathon Platform', required:true },
                { label:'Description', name:'description', placeholder:'What did you build and what problem does it solve?', required:true, textarea:true },
                { label:'Tech Stack (comma-separated)', name:'techStack', placeholder:'React, Node.js, MongoDB, Socket.io' },
                { label:'GitHub URL', name:'githubUrl', placeholder:'https://github.com/...' },
                { label:'Demo / Deployed URL', name:'demoUrl', placeholder:'https://your-app.vercel.app' },
                { label:'Tags (comma-separated)', name:'tags', placeholder:'AI, Web App, Open Source' },
              ].map(f => (
                <div key={f.name}>
                  <label style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>{f.label}</label>
                  {f.textarea
                    ? <textarea name={f.name} value={form[f.name]} onChange={handle} placeholder={f.placeholder} required={f.required} rows={3} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none', resize:'vertical' }} />
                    : <input name={f.name} value={form[f.name]} onChange={handle} placeholder={f.placeholder} required={f.required} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }} />
                  }
                </div>
              ))}
              {myTeams.length > 0 && (
                <div>
                  <label style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Link to Team (optional)</label>
                  <select name="teamId" value={form.teamId} onChange={handle} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
                    <option value="">No team</option>
                    {myTeams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:24 }}>
              <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={loading} style={{ padding:'10px 28px' }}>{loading ? 'Publishing…' : '🚀 Publish Project'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Showcase() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    Promise.all([projectService.getAll(), teamService.getAll()])
      .then(([pRes, tRes]) => {
        setProjects(pRes.data);
        setFiltered(pRes.data);
        setMyTeams(tRes.data.filter(t => t.members?.some(m => m._id === user?._id)));
      })
      .catch(() => setError('Failed to load projects'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!search.trim()) { setFiltered(projects); return; }
    const q = search.toLowerCase();
    setFiltered(projects.filter(p =>
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.techStack?.some(t => t.toLowerCase().includes(q))
    ));
  }, [search, projects]);

  const handleLike = async (id) => {
    try {
      const res = await projectService.like(id);
      setProjects(prev=>prev.map(p=>p._id===id?res.data:p));
    } catch(err) {setError(err.response?.data?.message||'Unable to update like')}
  };

  const handleRemove=async id=>{if(!window.confirm('Delete this project from the showcase?'))return;try{await projectService.remove(id);setProjects(prev=>prev.filter(p=>p._id!==id));}catch(e){setError(e.response?.data?.message||'Unable to delete project')}};
  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1100 }}>
      <PageHeader title="Project Showcase" subtitle="Discover what teams have built at hackathons"
        action={<button className="btn-primary" onClick={() => setShowPublish(true)}>🚀 Publish Project</button>}
      />
      <Alert type="error" message={error} />

      {/* Stats bar */}
      <div className="glass anim-fade-up" style={{ borderRadius:16, padding:'14px 22px', marginBottom:22, display:'flex', gap:28, alignItems:'center',flexWrap:'wrap' }}>
        <div style={{ display:'flex', gap:24 }}>
          {[
            { label:'Projects', value:projects.length, color:'#00c8ff' },
            { label:'Total Likes', value:projects.reduce((s,p)=>s+(p.likes?.length||0),0), color:'#ff4f9a' },
            { label:'Total Views', value:projects.reduce((s,p)=>s+(p.views||0),0), color:'#00ffaa' },
          ].map(s => (
            <div key={s.label} style={{ textAlign:'center' }}>
              <div style={{ fontSize:22, fontWeight:900, color:s.color }}>{s.value}</div>
              <div style={{ fontSize:11, color:'var(--muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div className="search-bar" style={{ flex:1 }}>
          <Icon name="search" size={18}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search projects, tech stack..." />
          {search && <button onClick={()=>setSearch('')} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer' }}>✕</button>}
        </div>
      </div>

      {filtered.length === 0
        ? <EmptyState icon="🚀" title="No projects yet" subtitle="Be the first to publish a project!" action={<button className="btn-primary" onClick={()=>setShowPublish(true)}>Publish Project</button>} />
        : <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))', gap:18 }}>
            {filtered.map((p, i) => <div key={p._id} className={`anim-fade-up d${Math.min(i+1,6)}`}><ProjectCard project={p} onLike={handleLike} onRemove={handleRemove} myId={user?._id} /></div>)}
          </div>
      }

      {showPublish && <PublishModal myTeams={myTeams} onClose={() => setShowPublish(false)} onPublished={load} />}
    </div>
  );
}
