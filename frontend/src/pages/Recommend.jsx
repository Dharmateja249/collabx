import { useEffect, useState } from 'react';
import { userService, teamService } from '../services';
import { Avatar, SkillTag, Spinner, Alert, EmptyState, PageHeader } from '../components/common';
import { useAuth } from '../context/AuthContext';

// ── Profile Modal ─────────────────────────────────────────────────────────────
function ProfileModal({ person, myTeams, onClose }) {
  const [inviteState, setInviteState] = useState({});
  const [showTeams, setShowTeams] = useState(false);
  const [activeTab, setActiveTab] = useState('about');

  const handleInvite = async (teamId) => {
    setInviteState(s => ({ ...s, [teamId]: 'sending' }));
    try {
      await teamService.invite(teamId, person._id);
      setInviteState(s => ({ ...s, [teamId]: 'sent' }));
    } catch (err) {
      setInviteState(s => ({ ...s, [teamId]: 'error' }));
      alert(err.response?.data?.message || 'Could not send invite');
    }
  };

  const scoreColor = person.compatibilityScore >= 70 ? '#00ffaa' : person.compatibilityScore >= 40 ? '#00c8ff' : '#4a6080';
  const avColors = { available: 'badge-green', busy: 'badge-orange', 'open-to-offers': 'badge-cyan' };
  const achIcons = { hackathon_win: '🏆', open_source: '⚡', certification: '📜', project: '◧', award: '🥇', other: '✦' };
  const tabs = ['about', 'skills', 'achievements'];

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(4,7,15,0.85)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div onClick={e => e.stopPropagation()} className="glass anim-pop"
        style={{ width: '100%', maxWidth: 560, borderRadius: 24, overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div style={{ padding: '28px 28px 20px', borderBottom: '1px solid var(--border)', position: 'relative', background: 'linear-gradient(135deg,rgba(0,200,255,0.04),rgba(180,122,255,0.04))' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border2)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>

          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
            <div className="anim-float">
              <Avatar name={person.name} size="xl" index={0} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>{person.name}</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className={`badge ${avColors[person.availability] || 'badge-green'}`}>● {person.availability || 'available'}</span>
                {person.college && <span className="badge badge-purple">🎓 {person.college}</span>}
              </div>
              {person.bio && <p style={{ fontSize: 13, color: 'rgba(232,240,254,0.65)', lineHeight: 1.6 }}>{person.bio}</p>}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                {person.github && <a href={person.github} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--muted)', textDecoration: 'none', padding: '4px 10px', border: '1px solid var(--border2)', borderRadius: 8 }}>GitHub ↗</a>}
                {person.linkedin && <a href={person.linkedin} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--muted)', textDecoration: 'none', padding: '4px 10px', border: '1px solid var(--border2)', borderRadius: 8 }}>LinkedIn ↗</a>}
              </div>
            </div>
            {/* Score badge */}
            <div style={{ flexShrink: 0, textAlign: 'center', padding: '10px 16px', borderRadius: 14, background:'var(--surface)',border:'1px solid var(--border)' }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: scoreColor, lineHeight: 1 }}>{person.compatibilityScore}</div>
              <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 3, letterSpacing: '0.06em' }}>% MATCH</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '14px 28px 0', borderBottom: '1px solid var(--border)' }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              style={{ padding: '8px 18px', borderRadius: '10px 10px 0 0', border: 'none', background: activeTab === t ? 'rgba(0,200,255,0.1)' : 'transparent', color: activeTab === t ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer', fontFamily: 'Outfit', fontWeight: 600, fontSize: 13, textTransform: 'capitalize', transition: 'all 0.2s', borderBottom: activeTab === t ? '2px solid var(--accent)' : '2px solid transparent' }}>
              {t}
              {t === 'achievements' && person.achievements?.length > 0 && (
                <span style={{ marginLeft: 6, fontSize: 10, background: 'rgba(0,200,255,0.2)', padding: '1px 6px', borderRadius: 99 }}>{person.achievements.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px' }}>

          {/* About tab */}
          {activeTab === 'about' && (
            <div className="anim-fade-in">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'College', value: person.college || '—' },
                  { label: 'Availability', value: person.availability || 'available' },
                  { label: 'Skills', value: `${person.skills?.length || 0} listed` },
                  { label: 'Achievements', value: `${person.achievements?.length || 0} listed` },
                ].map(s => (
                  <div key={s.label} style={{ background: 'rgba(8,13,26,0.6)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px' }}>
                    <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>{s.label}</div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{s.value}</div>
                  </div>
                ))}
              </div>
              {person.sharedSkills?.length > 0 && (
                <div style={{ background: 'rgba(0,255,170,0.05)', border: '1px solid rgba(0,255,170,0.2)', borderRadius: 12, padding: '14px 16px' }}>
                  <div style={{ fontSize: 12, color: 'var(--green)', fontWeight: 700, marginBottom: 8 }}>✦ Skills you share</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {person.sharedSkills.map(s => <span key={s} style={{ fontFamily: 'JetBrains Mono', fontSize: 11, background: 'rgba(0,255,170,0.1)', border: '1px solid rgba(0,255,170,0.3)', color: '#00ffaa', padding: '3px 10px', borderRadius: 6 }}>{s}</span>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Skills tab */}
          {activeTab === 'skills' && (
            <div className="anim-fade-in">
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Technical Skills</div>
                {person.skills?.length > 0
                  ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {person.skills.map(s => {
                        const isShared = person.sharedSkills?.includes(s.toLowerCase());
                        return <span key={s} style={{ fontFamily: 'JetBrains Mono', fontSize: 11, background: isShared ? 'rgba(0,255,170,0.1)' : 'rgba(0,200,255,0.07)', border: `1px solid ${isShared ? 'rgba(0,255,170,0.3)' : 'rgba(0,200,255,0.2)'}`, color: isShared ? '#00ffaa' : '#00c8ff', padding: '4px 12px', borderRadius: 6 }}>{isShared && '✦ '}{s}</span>;
                      })}
                    </div>
                  : <div style={{ color: 'var(--muted)', fontSize: 13 }}>No skills listed.</div>
                }
              </div>
              {person.interests?.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Interests</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {person.interests.map(i => <span key={i} className="badge badge-purple">{i}</span>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Achievements tab */}
          {activeTab === 'achievements' && (
            <div className="anim-fade-in">
              {person.achievements?.length > 0
                ? person.achievements.map((a, i) => (
                    <div key={i} style={{ display: 'flex', gap: 14, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,215,0,0.08)', border: '1px solid rgba(255,215,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                        {achIcons[a.type] || '✦'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{a.title}</div>
                        {a.description && <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 4, lineHeight: 1.5 }}>{a.description}</div>}
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className="badge badge-orange" style={{ fontSize: 10 }}>{a.type?.replace('_', ' ')}</span>
                          {a.date && <span style={{ fontSize: 11, color: 'var(--muted)' }}>{new Date(a.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>}
                          {a.link && <a href={a.link} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: 'var(--accent)', textDecoration: 'none' }}>View ↗</a>}
                        </div>
                      </div>
                    </div>
                  ))
                : <div style={{ textAlign: 'center', padding: '32px', color: 'var(--muted)' }}>
                    <div style={{ fontSize: 32, marginBottom: 10 }}>🏆</div>
                    <div>No achievements listed yet.</div>
                  </div>
              }
            </div>
          )}
        </div>

        {/* Footer — Invite */}
        {myTeams.length > 0 && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid var(--border)', background: 'rgba(4,7,15,0.5)' }}>
            {!showTeams
              ? <button onClick={() => setShowTeams(true)} className="btn-primary" style={{ width: '100%', padding: '12px', fontSize: 14 }}>
                  📩 Invite to My Team
                </button>
              : <div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>Choose which team to invite them to:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {myTeams.map(t => {
                      const state = inviteState[t._id];
                      return (
                        <button key={t._id} onClick={() => state !== 'sent' && handleInvite(t._id)}
                          style={{ padding: '8px 18px', borderRadius: 10, border: `1px solid ${state === 'sent' ? 'rgba(0,255,170,0.4)' : 'rgba(0,200,255,0.3)'}`, background: state === 'sent' ? 'rgba(0,255,170,0.1)' : 'rgba(0,200,255,0.08)', color: state === 'sent' ? 'var(--green)' : 'var(--accent)', fontSize: 13, fontFamily: 'Outfit', cursor: state === 'sent' ? 'default' : 'pointer', fontWeight: 600, transition: 'all 0.2s' }}>
                          {state === 'sending' ? '…' : state === 'sent' ? '✓ Invited!' : t.name}
                        </button>
                      );
                    })}
                    <button onClick={() => setShowTeams(false)} className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>Cancel</button>
                  </div>
                </div>
            }
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Recommend() {
  const { user } = useAuth();
  const [recs, setRecs] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([userService.recommend(), teamService.getAll()])
      .then(([rRes, tRes]) => {
        setRecs(rRes.data); setFiltered(rRes.data);
        setMyTeams(tRes.data.filter(t => t.leader?._id === user?._id && t.isOpen !== false));
      })
      .catch(() => setError('Failed to load recommendations'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!search.trim()) { setFiltered(recs); return; }
    const q = search.toLowerCase();
    setFiltered(recs.filter(r =>
      r.name?.toLowerCase().includes(q) ||
      r.skills?.some(s => s.toLowerCase().includes(q)) ||
      r.college?.toLowerCase().includes(q)
    ));
  }, [search, recs]);

  if (loading) return <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}><Spinner size="lg" /></div>;

  return (
    <div style={{ padding: '36px 40px', maxWidth: 900 }}>
      <PageHeader title="Find Teammates" subtitle="Skill-ranked matches · explore compatibility and connect" />
      <Alert type="error" message={error} />

      {/* Search */}
      <div className="search-bar anim-fade-up" style={{ marginBottom: 20 }}>
        <span style={{ color: 'var(--muted)', fontSize: 16 }}>⌕</span>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, skill, or college..." />
        {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 14 }}>✕</button>}
      </div>

      {/* Algorithm bar */}
      <div className="glass anim-fade-up d1" style={{ borderRadius: 16, padding: '14px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 18 }}>⚡</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>Compatibility Algorithm Active</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Skill match (60%) + Interests (40%) + Availability (+10%) + Achievements bonus</div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)', background: 'rgba(0,200,255,0.06)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 8, padding: '5px 12px' }}>
          👆 Click any card for full profile
        </div>
      </div>

      {filtered.length === 0
        ? <EmptyState icon="🔍" title={search ? 'No results found' : 'No recommendations yet'} subtitle={search ? 'Try a different search' : 'Add skills to your profile to find matches'} />
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((r, i) => {
              const scoreColor = r.compatibilityScore >= 70 ? 'var(--green)' : r.compatibilityScore >= 40 ? 'var(--accent)' : 'var(--muted)';
              return (
                <div key={r._id} className={`glass glass-hover anim-fade-up d${Math.min(i + 1, 6)}`}
                  onClick={() => setSelected(r)}
                  style={{ borderRadius: 18, padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}>
                  {/* Rank */}
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, width: 20, textAlign: 'center', flexShrink: 0 }}>#{i + 1}</div>
                  <Avatar name={r.name} size="lg" index={i % 4} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: 16 }}>{r.name}</span>
                      <span className={`badge ${r.availability === 'available' ? 'badge-green' : 'badge-muted'}`}>{r.availability || 'available'}</span>
                      {r.achievements?.length > 0 && <span className="badge badge-orange">🏆 {r.achievements.length}</span>}
                    </div>
                    {r.college && <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>🎓 {r.college}</div>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {r.skills?.slice(0, 4).map(s => <SkillTag key={s} skill={s} />)}
                      {r.skills?.length > 4 && <span style={{ fontSize: 11, color: 'var(--muted)', alignSelf: 'center' }}>+{r.skills.length - 4} more</span>}
                    </div>
                  </div>
                  {/* Score */}
                  <div style={{ flexShrink: 0, textAlign: 'center', padding: '8px 14px', borderRadius: 12, background: `${scoreColor}11`, border: `1px solid ${scoreColor}33` }}>
                    <div style={{ fontSize: 24, fontWeight: 900, color: scoreColor, lineHeight: 1 }}>{r.compatibilityScore}</div>
                    <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 3 }}>% MATCH</div>
                  </div>
                  <div style={{ fontSize: 18, color: 'var(--muted)', flexShrink: 0 }}>›</div>
                </div>
              );
            })}
          </div>
        )
      }

      {/* Profile Modal */}
      {selected && <ProfileModal person={selected} myTeams={myTeams} onClose={() => setSelected(null)} />}
    </div>
  );
}
