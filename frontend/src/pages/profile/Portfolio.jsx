import { useState } from 'react';
import {useSearchParams} from 'react-router-dom';
import PortfolioProjects from './PortfolioProjects';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services';
import { Button, Input, SkillTag, Alert, Avatar, PageHeader } from '../../components/common';

const ACHIEVEMENT_TYPES = [
  { value: 'hackathon_win', label: '🏆 Hackathon Win',    color: '#ffd700' },
  { value: 'open_source',   label: '🔧 Open Source',      color: '#00ffaa' },
  { value: 'certification', label: '📜 Certification',    color: '#00c8ff' },
  { value: 'project',       label: '◧ Project',           color: '#b47aff' },
  { value: 'award',         label: '🥇 Award',            color: '#ff8c42' },
  { value: 'other',         label: '✦ Other',             color: '#4a6080' },
];

const typeColor  = (t) => ACHIEVEMENT_TYPES.find(a => a.value === t)?.color || '#4a6080';
const typeLabel  = (t) => ACHIEVEMENT_TYPES.find(a => a.value === t)?.label || t;

export default function Portfolio() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing]   = useState(false);
  const [params,setParams]=useSearchParams();
  const tabs = ['about','skills','projects','achievements','hackathons'];
  const activeTab=tabs.includes(params.get('tab'))?params.get('tab'):'about';
  const setActiveTab=tab=>setParams({tab});
  const [saving, setSaving]     = useState(false);
  const [success, setSuccess]   = useState('');
  const [error, setError]       = useState('');

  const [form, setForm] = useState({
    name: user?.name || '', bio: user?.bio || '',
    college: user?.college || '', github: user?.github || '',
    linkedin: user?.linkedin || '', portfolio: user?.portfolio || '',
    availability: user?.availability || 'available',
    skillInput: '', interestInput: '',
    skills: user?.skills || [], interests: user?.interests || [],
    achievements: user?.achievements || [],
  });

  const [newAch, setNewAch] = useState({ title:'', description:'', type:'hackathon_win', date:'', link:'' });
  const [addingAch, setAddingAch] = useState(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const addSkill = () => {
    const s = form.skillInput.trim();
    if (s && !form.skills.includes(s)) setForm(f => ({ ...f, skills:[...f.skills,s], skillInput:'' }));
  };
  const addInterest = () => {
    const s = form.interestInput.trim();
    if (s && !form.interests.includes(s)) setForm(f => ({ ...f, interests:[...f.interests,s], interestInput:'' }));
  };
  const addAchievement = () => {
    if (!newAch.title.trim()) return;
    setForm(f => ({ ...f, achievements:[...f.achievements, { ...newAch, _id: Date.now().toString() }] }));
    setNewAch({ title:'', description:'', type:'hackathon_win', date:'', link:'' });
    setAddingAch(false);
  };
  const removeAchievement = (id) => setForm(f => ({ ...f, achievements: f.achievements.filter(a => a._id !== id) }));

  const handleSave = async () => {
    setSaving(true); setError('');
    try {
      const res = await userService.updateProfile({
        name: form.name, bio: form.bio, college: form.college,
        github: form.github, linkedin: form.linkedin, portfolio: form.portfolio,
        availability: form.availability, skills: form.skills,
        interests: form.interests, achievements: form.achievements,
      });
      updateUser(res.data);
      setSuccess('Profile saved!'); setEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch(err) { setError(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const avColors = { available:'badge-green', busy:'badge-orange', 'open-to-offers':'badge-cyan' };


  return (
    <div style={{ padding:'36px 40px', maxWidth:900 }}>
      <PageHeader title="Portfolio"
        subtitle="Your public developer profile — shown to potential teammates"
        action={!editing
          ? <button className="btn-ghost" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          : <div style={{ display:'flex', gap:8 }}>
              <button className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
            </div>
        }
      />

      <Alert type="success" message={success} />
      <Alert type="error"   message={error}   />

      {/* Hero card */}
      <div className="glass cx-portfolio-hero anim-fade-up" style={{ borderRadius:16, padding:28, marginBottom:20, position:'relative', overflow:'hidden' }}>
        <div className="cx-portfolio-cover"/>
        <div style={{ display:'flex', alignItems:'center', gap:20, marginBottom:18,flexWrap:'wrap' }}>
          <div className="cx-portfolio-avatar"><Avatar name={user?.name} size="xl" index={0} /></div>
          <div style={{ flex:1 }}>
            {editing
              ? <input name="name" value={form.name} onChange={handle} className="input-field" style={{ fontSize:20, fontWeight:700, marginBottom:8 }} />
              : <h2 style={{ fontSize:24, fontWeight:800, letterSpacing:'-0.02em', marginBottom:4 }}>{user?.name}</h2>
            }
            <div style={{ fontSize:13, color:'var(--muted)', marginBottom:8 }}>{user?.email}</div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <span className={`badge ${avColors[user?.availability] || 'badge-muted'}`}>● {user?.availability || 'available'}</span>
              {user?.college && <span className="badge badge-purple">🎓 {user.college}</span>}
              {user?.achievements?.length > 0 && <span className="badge badge-orange">🏆 {user.achievements.length} achievement{user.achievements.length > 1 ? 's' : ''}</span>}
            </div>
          </div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {user?.github    && <a href={user.github}    target="_blank" rel="noreferrer" style={{ padding:'7px 14px', borderRadius:10, border:'1px solid var(--border2)', color:'var(--muted)', fontSize:12, textDecoration:'none' }}>GitHub ↗</a>}
            {user?.linkedin  && <a href={user.linkedin}  target="_blank" rel="noreferrer" style={{ padding:'7px 14px', borderRadius:10, border:'1px solid var(--border2)', color:'var(--muted)', fontSize:12, textDecoration:'none' }}>LinkedIn ↗</a>}
            {user?.portfolio && <a href={user.portfolio} target="_blank" rel="noreferrer" style={{ padding:'7px 14px', borderRadius:10, border:'1px solid rgba(0,200,255,0.3)', color:'var(--accent)', fontSize:12, textDecoration:'none' }}>Portfolio ↗</a>}
          </div>
        </div>
        {editing
          ? <textarea name="bio" value={form.bio} onChange={handle} placeholder="Tell the world about yourself..." rows={3}
              style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'12px 16px', fontFamily:'Outfit', fontSize:14, outline:'none', resize:'vertical' }} />
          : user?.bio && <p style={{ fontSize:14, color:'var(--muted)', lineHeight:1.7 }}>{user.bio}</p>
        }
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:6, marginBottom:20,flexWrap:'wrap' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            style={{ padding:'9px 20px', borderRadius:10, border:`1px solid ${activeTab===t?'rgba(0,200,255,0.3)':'var(--border2)'}`, background:activeTab===t?'rgba(0,200,255,0.1)':'transparent', color:activeTab===t?'var(--accent)':'var(--muted)', cursor:'pointer', fontFamily:'Outfit', fontWeight:500, fontSize:13, textTransform:'capitalize', transition:'all 0.2s' }}>
            {t === 'achievements' ? `🏆 Achievements (${form.achievements.length})` : t}
          </button>
        ))}
      </div>

      {/* About tab */}
      {activeTab === 'about' && (
        <div className="glass anim-fade-in" style={{ borderRadius:16, padding:24 }}>
          <h3 style={{ fontSize:12, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)', marginBottom:18 }}>Details</h3>
          {editing
            ? <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                <Input label="College" name="college" value={form.college} onChange={handle} placeholder="BVRIT" />
                <div>
                  <label style={{ fontSize:12, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em', display:'block', marginBottom:6 }}>Availability</label>
                  <select name="availability" value={form.availability} onChange={handle} className="input-field">
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
                    <option value="open-to-offers">Open to Offers</option>
                  </select>
                </div>
                <Input label="GitHub URL"    name="github"    value={form.github}    onChange={handle} placeholder="https://github.com/..." />
                <Input label="LinkedIn URL"  name="linkedin"  value={form.linkedin}  onChange={handle} placeholder="https://linkedin.com/in/..." />
                <Input label="Portfolio URL" name="portfolio" value={form.portfolio} onChange={handle} placeholder="https://yoursite.com" style={{ gridColumn:'span 2' }} />
              </div>
            : <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:20 }}>
                {[
                  { label:'College',      value: user?.college      || '—' },
                  { label:'Availability', value: user?.availability || 'available' },
                  { label:'Hackathons',   value: user?.hackathonsParticipated?.length || 0 },
                  { label:'Teams',        value: user?.teams?.length || 0 },
                  { label:'Skills',       value: user?.skills?.length || 0 },
                  { label:'Achievements', value: user?.achievements?.length || 0 },
                ].map(s => (
                  <div key={s.label}>
                    <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6 }}>{s.label}</div>
                    <div style={{ fontWeight:700, fontSize:16 }}>{s.value}</div>
                  </div>
                ))}
              </div>
          }
        </div>
      )}

      {/* Skills tab */}
      {activeTab === 'skills' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="glass anim-fade-in" style={{ borderRadius:16, padding:24 }}>
            <div style={{ fontSize:12, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)', marginBottom:14 }}>Technical Skills</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:editing?14:0 }}>
              {form.skills.map(s => <SkillTag key={s} skill={s} onRemove={editing ? () => setForm(f=>({...f,skills:f.skills.filter(x=>x!==s)})) : null} />)}
              {form.skills.length === 0 && <span style={{ fontSize:13, color:'var(--muted)' }}>No skills yet.</span>}
            </div>
            {editing && (
              <div style={{ display:'flex', gap:8 }}>
                <input value={form.skillInput} onChange={e=>setForm(f=>({...f,skillInput:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),addSkill())} placeholder="Add skill (e.g. React)" className="input-field" />
                <button className="btn-ghost" onClick={addSkill}>Add</button>
              </div>
            )}
          </div>
          <div className="glass anim-fade-in" style={{ borderRadius:16, padding:24 }}>
            <div style={{ fontSize:12, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--muted)', marginBottom:14 }}>Interests</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:editing?14:0 }}>
              {form.interests.map(i => (
                <span key={i} className="badge badge-purple" style={{ cursor:editing?'pointer':'default' }}
                  onClick={editing ? () => setForm(f=>({...f,interests:f.interests.filter(x=>x!==i)})) : undefined}>
                  {i}{editing && ' ✕'}
                </span>
              ))}
              {form.interests.length === 0 && <span style={{ fontSize:13, color:'var(--muted)' }}>No interests yet.</span>}
            </div>
            {editing && (
              <div style={{ display:'flex', gap:8 }}>
                <input value={form.interestInput} onChange={e=>setForm(f=>({...f,interestInput:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),addInterest())} placeholder="Add interest (e.g. AI/ML)" className="input-field" />
                <button className="btn-ghost" onClick={addInterest}>Add</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Achievements tab */}
      {activeTab === 'achievements' && (
        <div className="anim-fade-in">
          {editing && (
            <div style={{ marginBottom:16 }}>
              {!addingAch
                ? <button className="btn-primary" onClick={() => setAddingAch(true)}>+ Add Achievement</button>
                : (
                  <div className="glass" style={{ borderRadius:16, padding:20, marginBottom:16 }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:14, color:'var(--accent)' }}>New Achievement</div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
                      <Input label="Title" value={newAch.title} onChange={e=>setNewAch(a=>({...a,title:e.target.value}))} placeholder="1st place at HackIndia" style={{ gridColumn:'span 2' }} />
                      <div>
                        <label style={{ fontSize:12, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em', display:'block', marginBottom:6 }}>Type</label>
                        <select value={newAch.type} onChange={e=>setNewAch(a=>({...a,type:e.target.value}))} className="input-field">
                          {ACHIEVEMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                      </div>
                      <Input label="Date" type="date" value={newAch.date} onChange={e=>setNewAch(a=>({...a,date:e.target.value}))} />
                      <Input label="Description" value={newAch.description} onChange={e=>setNewAch(a=>({...a,description:e.target.value}))} placeholder="Brief description" style={{ gridColumn:'span 2' }} />
                      <Input label="Link (optional)" value={newAch.link} onChange={e=>setNewAch(a=>({...a,link:e.target.value}))} placeholder="https://..." style={{ gridColumn:'span 2' }} />
                    </div>
                    <div style={{ display:'flex', gap:8 }}>
                      <button className="btn-primary" onClick={addAchievement}>Add</button>
                      <button className="btn-ghost" onClick={() => setAddingAch(false)}>Cancel</button>
                    </div>
                  </div>
                )
              }
            </div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {form.achievements.length === 0
              ? <div className="glass" style={{ borderRadius:16, padding:40, textAlign:'center', color:'var(--muted)' }}>
                  <div style={{ fontSize:32, marginBottom:12 }}>🏆</div>
                  <div style={{ fontWeight:600, marginBottom:6 }}>No achievements yet</div>
                  <div style={{ fontSize:13 }}>Add hackathon wins, certifications, projects and more</div>
                </div>
              : form.achievements.map(a => {
                  const color = typeColor(a.type);
                  return (
                    <div key={a._id} className="glass" style={{ borderRadius:14, padding:'16px 20px', display:'flex', alignItems:'flex-start', gap:14 }}>
                      <div style={{ width:40, height:40, borderRadius:12, background:`${color}18`, border:`1px solid ${color}33`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                        {typeLabel(a.type).split(' ')[0]}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:700, fontSize:15, marginBottom:4 }}>{a.title}</div>
                        {a.description && <div style={{ fontSize:13, color:'var(--muted)', marginBottom:6 }}>{a.description}</div>}
                        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                          <span style={{ fontSize:11, padding:'2px 10px', borderRadius:100, background:`${color}15`, border:`1px solid ${color}30`, color }}>{typeLabel(a.type)}</span>
                          {a.date && <span style={{ fontSize:11, color:'var(--muted)' }}>{new Date(a.date).toLocaleDateString('en-IN',{year:'numeric',month:'short'})}</span>}
                          {a.link && <a href={a.link} target="_blank" rel="noreferrer" style={{ fontSize:11, color:'var(--accent)', textDecoration:'none' }}>View ↗</a>}
                        </div>
                      </div>
                      {editing && (
                        <button onClick={() => removeAchievement(a._id)} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:14, padding:4, opacity:0.6 }}>✕</button>
                      )}
                    </div>
                  );
                })
            }
          </div>
        </div>
      )}

      {activeTab==='projects'&&<PortfolioProjects/>}
      {/* Hackathons tab */}
      {activeTab === 'hackathons' && (
        <div className="glass anim-fade-in" style={{ borderRadius:16, padding:24 }}>
          {user?.hackathonsParticipated?.length === 0
            ? <div style={{ textAlign:'center', padding:32, color:'var(--muted)' }}>No hackathons yet.</div>
            : user?.hackathonsParticipated?.map((h, i) => (
                <div key={h._id||i} style={{ display:'flex', alignItems:'center', gap:14, padding:'14px 0', borderBottom:'1px solid var(--border)' }}>
                  <div style={{ width:36, height:36, borderRadius:10, background:'rgba(0,200,255,0.1)', border:'1px solid rgba(0,200,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>⚡</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:14 }}>{h.title || 'Hackathon'}</div>
                    {h.startDate && <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{new Date(h.startDate).toLocaleDateString()}</div>}
                  </div>
                  <span className="badge badge-green">Participated</span>
                </div>
              ))
          }
        </div>
      )}
    </div>
  );
}
