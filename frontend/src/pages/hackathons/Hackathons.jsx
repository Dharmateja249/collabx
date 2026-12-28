import Icon from '../../components/common/Icon';
import {useAuth} from '../../context/AuthContext';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { hackathonService } from '../../services';
import { Button, Badge, Spinner, Alert, EmptyState, PageHeader } from '../../components/common';

export default function Hackathons() {
  const {user}=useAuth();
  const [hackathons, setHackathons] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [joinedIds, setJoinedIds] = useState(new Set());
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    hackathonService.getAll()
      .then(r => {
        setHackathons(r.data);
        setFiltered(r.data);
        setJoinedIds(new Set(r.data.filter(h=>h.participants?.some(p=>(p?._id||p)===user?._id)).map(h=>h._id)));
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    let res = hackathons;
    if (search) res = res.filter(h => h.title?.toLowerCase().includes(search.toLowerCase()) || h.themes?.some(t => t.toLowerCase().includes(search.toLowerCase())));
    if (activeFilter !== 'All') res = res.filter(h => h.themes?.some(t => t.toLowerCase().includes(activeFilter.toLowerCase())));
    setFiltered(res);
  }, [search, activeFilter, hackathons]);

  const filters = ['All','AI','FinTech','HealthTech','Climate','Web3','IoT'];
  const ICONS = ['spark','target','check','cube','board','calendar','bulb','users'];
  const COLORS = ['#a79aff','#69b7a4','#88a9ea','#e2ad79','#cba0e1'];

  const handleJoin = async (id, e) => {
    e.stopPropagation();
    if (joinedIds.has(id)) return;
    try {
      await hackathonService.join(id);
      setJoinedIds(s => new Set([...s, id]));
      setHackathons(old=>old.map(h=>h._id===id?{...h,participants:[...(h.participants||[]),user?._id]}:h));
    } catch(err) { alert(err.response?.data?.message || 'Could not join'); }
  };

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1100 }}>
      <PageHeader title="Hackathons" subtitle="Discover events and form your dream team" action={<button className="btn-primary" onClick={() => setShowCreate(true)}>+ Create Hackathon</button>} />

      <Alert type="error" message={error} />

      <section className="cx-directory-banner"><div><div className="cx-overline">DISCOVER OPPORTUNITIES</div><h2>Find your next challenge.</h2><p>Explore events, meet collaborators and put your skills to work.</p></div><div className="cx-directory-count"><Icon name="calendar" size={24}/><strong>{hackathons.length}</strong><small>Events in directory</small></div></section>
      {/* Search + filters */}
      <div className="anim-fade-up" style={{ display:'flex', gap:12, marginBottom:24, alignItems:'center', flexWrap:'wrap' }}>
        <div className="search-bar" style={{ flex:1, minWidth:240 }}>
          <Icon name="search" size={18}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search hackathons..." />
          {search && <button onClick={()=>setSearch('')} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer' }}>✕</button>}
        </div>
        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
          {filters.map(f => (
            <button key={f} onClick={() => setActiveFilter(f)}
              style={{ padding:'8px 16px', borderRadius:100, border:`1px solid ${activeFilter===f?'rgba(0,200,255,0.4)':'var(--border2)'}`, background: activeFilter===f?'rgba(0,200,255,0.12)':'transparent', color: activeFilter===f?'var(--accent)':'var(--muted)', cursor:'pointer', fontSize:12, fontFamily:'Outfit', fontWeight:500, transition:'all 0.2s' }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {showCreate && <CreateForm onClose={() => setShowCreate(false)} onCreated={load} />}

      {filtered.length === 0
        ? <EmptyState icon="⚡" title="No hackathons found" subtitle="Try a different filter or create one!" action={<button className="btn-primary" onClick={() => setShowCreate(true)}>Create Hackathon</button>} />
        : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,310px),1fr))', gap:16 }}>
            {filtered.map((h, i) => {
              const color = COLORS[i % COLORS.length];
              const icon = ICONS[i % ICONS.length];
              return (
                <div key={h._id} className={`glass cx-discovery-card anim-fade-up d${Math.min(i+1,6)}`}  style={{ borderRadius:20, padding:24, position:'relative', overflow:'hidden' }}>
                  <div style={{ position:'absolute', top:-30, right:-30, width:100, height:100, borderRadius:'50%', background:color, opacity:0.06 }} />
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
                    <div style={{ width:48, height:48, borderRadius:14, background:`${color}18`, border:`1px solid ${color}33`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}><Icon name={icon} size={23}/></div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ fontSize:11, color:'var(--muted)', marginBottom:4 }}>{new Date(h.startDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'})} → {new Date(h.endDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}</div>
                      <span className={`badge ${h.isActive?'badge-green':'badge-muted'}`}>{h.isActive?'Active':'Closed'}</span>
                    </div>
                  </div>
                  <h3 className="cx-discovery-title"><button onClick={()=>navigate('/hackathons/'+h._id)}>{h.title}</button></h3>
                  <p style={{ fontSize:13, color:'var(--muted)', marginBottom:14, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{h.description}</p>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:16 }}>
                    {h.themes?.map(t => <span key={t} style={{ fontSize:11, padding:'3px 10px', borderRadius:100, background:`${color}15`, border:`1px solid ${color}30`, color }}>{t}</span>)}
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div style={{ fontSize:12, color:'var(--muted)', display:'flex', gap:14 }}>
                      <span className="cx-inline-icon"><Icon name="users" size={15}/> {h.participants?.length || 0} joined</span>
                      {h.prizePool && <span>🏆 {h.prizePool}</span>}
                    </div>
                    <button className="btn-primary" onClick={e => handleJoin(h._id, e)}
                      disabled={joinedIds.has(h._id)} style={{ padding:'8px 18px', fontSize:12 }}>
                      {joinedIds.has(h._id) ? 'Joined' : 'Join event'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      }
    </div>
  );
}

function CreateForm({ onClose, onCreated }) {
  const [form, setForm] = useState({ title:'', description:'', themes:'', startDate:'', endDate:'', location:'Online', prizePool:'', maxTeamSize:5 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      await hackathonService.create({ ...form, themes: form.themes.split(',').map(t=>t.trim()).filter(Boolean), teamSize:{ min:1, max:Number(form.maxTeamSize) } });
      onCreated(); onClose();
    } catch(err) { setError(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="glass anim-fade-in" style={{ borderRadius:20, padding:28, marginBottom:24 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <h3 style={{ fontWeight:700, fontSize:18 }}>Create Hackathon</h3>
        <button onClick={onClose} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:18 }}>✕</button>
      </div>
      <Alert type="error" message={error} />
      <form onSubmit={handleSubmit}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
          {[
            { label:'Title', name:'title', placeholder:'HackIndia 2025', col:2 },
            { label:'Description', name:'description', placeholder:'What is this hackathon about?', col:2, textarea:true },
            { label:'Themes (comma-separated)', name:'themes', placeholder:'AI, Web3, IoT', col:2 },
            { label:'Start Date', name:'startDate', type:'date', col:1 },
            { label:'End Date', name:'endDate', type:'date', col:1 },
            { label:'Location', name:'location', placeholder:'Online', col:1 },
            { label:'Max Team Size', name:'maxTeamSize', type:'number', col:1 },
            { label:'Prize Pool', name:'prizePool', placeholder:'₹1,00,000', col:2 },
          ].map(f => (
            <div key={f.name} style={{ gridColumn: f.col===2?'span 2':'span 1' }}>
              <label htmlFor={'event-'+f.name} className="cx-form-label">{f.label}</label>
              {f.textarea
                ? <textarea id={'event-'+f.name} name={f.name} value={form[f.name]} onChange={handle} placeholder={f.placeholder} rows={3} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none', resize:'vertical' }} />
                : <input id={'event-'+f.name} name={f.name} type={f.type||'text'} value={form[f.name]} onChange={handle} placeholder={f.placeholder} className="input-field" required={['title','description','startDate','endDate'].includes(f.name)} />
              }
            </div>
          ))}
        </div>
        <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>{loading?'Creating…':'Create Hackathon'}</button>
        </div>
      </form>
    </div>
  );
}