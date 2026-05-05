import { useEffect, useState } from 'react';
import { teamService } from '../services';
import { Spinner, PageHeader, Avatar, Badge } from '../components/common';
import { useAuth } from '../context/AuthContext';

const COLUMNS = ['todo', 'inprogress', 'done'];
const COL_META = {
  todo:       { label:'To Do',       color:'#4a6080', badge:'badge-muted'   },
  inprogress: { label:'In Progress', color:'#00c8ff', badge:'badge-cyan'    },
  done:       { label:'Done ✓',      color:'#00ffaa', badge:'badge-green'   },
};

export default function Workspace() {
  const { user } = useAuth();
  const [myTeams, setMyTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [tasks, setTasks] = useState({ todo:[], inprogress:[], done:[] });
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState('');
  const [addingTo, setAddingTo] = useState(null);
  const [dragItem, setDragItem] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);

  useEffect(() => {
    teamService.getAll()
      .then(res => {
        const mine = res.data.filter(t => t.members?.some(m => m._id === user?._id));
        setMyTeams(mine);
        if (mine.length > 0) setSelectedTeam(mine[0]);
      })
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!selectedTeam) return;
    const key = `collabx_tasks_${selectedTeam._id}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try { setTasks(JSON.parse(saved)); } catch { setTasks({ todo:[], inprogress:[], done:[] }); }
    } else {
      setTasks({ todo:[], inprogress:[], done:[] });
    }
  }, [selectedTeam]);

  const saveTasks = (newTasks) => {
    setTasks(newTasks);
    if (selectedTeam) localStorage.setItem(`collabx_tasks_${selectedTeam._id}`, JSON.stringify(newTasks));
  };

  const addTask = (col) => {
    if (!newTask.trim()) return;
    const task = { id: Date.now().toString(), title: newTask.trim(), createdAt: new Date().toISOString(), priority: 'medium' };
    const updated = { ...tasks, [col]: [...tasks[col], task] };
    saveTasks(updated);
    setNewTask(''); setAddingTo(null);
  };

  const deleteTask = (col, id) => {
    saveTasks({ ...tasks, [col]: tasks[col].filter(t => t.id !== id) });
  };

  const moveTask = (fromCol, toCol, task) => {
    const updated = { ...tasks, [fromCol]: tasks[fromCol].filter(t => t.id !== task.id), [toCol]: [...tasks[toCol], task] };
    saveTasks(updated);
  };

  const onDragStart = (task, col) => { setDragItem(task); setDragFrom(col); };
  const onDrop = (col) => {
    if (dragItem && dragFrom && dragFrom !== col) moveTask(dragFrom, col, dragItem);
    setDragItem(null); setDragFrom(null);
  };

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  const totalTasks = Object.values(tasks).flat().length;
  const doneTasks = tasks.done.length;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1100, height:'100vh', display:'flex', flexDirection:'column' }}>
      <PageHeader title="Project Workspace" subtitle="Collaborate on tasks even after your hackathon ends" />

      {myTeams.length === 0 ? (
        <div className="glass" style={{ borderRadius:20, padding:48, textAlign:'center', color:'var(--muted)' }}>
          <div style={{ fontSize:40, marginBottom:16 }}>◧</div>
          <div style={{ fontWeight:600, fontSize:16, color:'var(--text)', marginBottom:8 }}>No teams yet</div>
          <div style={{ fontSize:14 }}>Join or create a team to access the project workspace.</div>
        </div>
      ) : (
        <>
          {/* Team selector + progress */}
          <div className="glass anim-fade-up" style={{ borderRadius:16, padding:'16px 20px', marginBottom:20, display:'flex', alignItems:'center', gap:16 }}>
            <div style={{ flex:1, display:'flex', gap:10, flexWrap:'wrap' }}>
              {myTeams.map(t => (
                <button key={t._id} onClick={() => setSelectedTeam(t)}
                  style={{ padding:'8px 16px', borderRadius:10, border:`1px solid ${selectedTeam?._id===t._id?'rgba(0,200,255,0.4)':'var(--border2)'}`, background: selectedTeam?._id===t._id?'rgba(0,200,255,0.1)':'transparent', color: selectedTeam?._id===t._id?'var(--accent)':'var(--muted)', cursor:'pointer', fontFamily:'Outfit', fontSize:13, fontWeight:600, transition:'all 0.2s' }}>
                  {t.name}
                  {t.isOpen === false && <span style={{ marginLeft:6, fontSize:10, color:'var(--green)' }}>● Ongoing</span>}
                </button>
              ))}
            </div>
            {totalTasks > 0 && (
              <div style={{ flexShrink:0, textAlign:'right' }}>
                <div style={{ fontSize:12, color:'var(--muted)', marginBottom:4 }}>{doneTasks}/{totalTasks} tasks complete</div>
                <div style={{ width:120, height:4, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
                  <div style={{ width:`${totalTasks>0?(doneTasks/totalTasks)*100:0}%`, height:'100%', background:'linear-gradient(90deg,var(--accent),var(--green))', transition:'width 0.6s', borderRadius:99 }} />
                </div>
              </div>
            )}
          </div>

          {/* Post-hackathon continuation banner */}
          {selectedTeam && !selectedTeam.isOpen && (
            <div className="anim-fade-up" style={{ background:'linear-gradient(135deg,rgba(0,255,170,0.08),rgba(0,200,255,0.05))', border:'1px solid rgba(0,255,170,0.2)', borderRadius:14, padding:'14px 20px', marginBottom:16, display:'flex', alignItems:'center', gap:12 }}>
              <span style={{ fontSize:20 }}>🚀</span>
              <div>
                <div style={{ fontWeight:700, color:'var(--green)', fontSize:14 }}>Post-Hackathon Project Continuation</div>
                <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>This team is continuing their project. Keep building together!</div>
              </div>
            </div>
          )}

          {/* Kanban board */}
          <div style={{ display:'flex', gap:16, flex:1, overflow:'hidden' }}>
            {COLUMNS.map(col => (
              <div key={col} className="kanban-col anim-fade-up"
                style={{ borderTop:`3px solid ${COL_META[col].color}` }}
                onDragOver={e => e.preventDefault()}
                onDrop={() => onDrop(col)}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ fontSize:13, fontWeight:700, color:COL_META[col].color }}>{COL_META[col].label}</span>
                    <span style={{ fontSize:11, background:'rgba(255,255,255,0.06)', padding:'2px 8px', borderRadius:100, color:'var(--muted)' }}>{tasks[col].length}</span>
                  </div>
                  <button onClick={() => setAddingTo(addingTo===col?null:col)}
                    style={{ width:24, height:24, borderRadius:6, border:'1px solid var(--border2)', background:'transparent', color:'var(--muted)', cursor:'pointer', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.2s' }}>
                    +
                  </button>
                </div>

                {addingTo === col && (
                  <div style={{ marginBottom:10 }}>
                    <input value={newTask} onChange={e=>setNewTask(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') addTask(col); if(e.key==='Escape') setAddingTo(null); }}
                      placeholder="Task title... (Enter to add)"
                      autoFocus
                      style={{ width:'100%', background:'rgba(8,13,26,0.9)', border:'1px solid var(--accent)', color:'var(--text)', borderRadius:10, padding:'10px 14px', fontFamily:'Outfit', fontSize:13, outline:'none', marginBottom:8 }} />
                    <div style={{ display:'flex', gap:6 }}>
                      <button onClick={() => addTask(col)} className="btn-primary" style={{ padding:'6px 14px', fontSize:12 }}>Add</button>
                      <button onClick={() => setAddingTo(null)} className="btn-ghost" style={{ padding:'6px 12px', fontSize:12 }}>Cancel</button>
                    </div>
                  </div>
                )}

                <div style={{ overflowY:'auto', flex:1 }}>
                  {tasks[col].map(task => (
                    <div key={task.id} className="kanban-card" draggable
                      onDragStart={() => onDragStart(task, col)}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8 }}>
                        <div style={{ fontSize:13, fontWeight:500, lineHeight:1.4, flex:1 }}>{task.title}</div>
                        <button onClick={() => deleteTask(col, task.id)}
                          style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:12, padding:2, flexShrink:0, opacity:0.6 }}>✕</button>
                      </div>
                      <div style={{ marginTop:10, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                        <div style={{ fontSize:10, color:'var(--muted)' }}>{new Date(task.createdAt).toLocaleDateString()}</div>
                        <div style={{ display:'flex', gap:4 }}>
                          {COLUMNS.filter(c=>c!==col).map(c => (
                            <button key={c} onClick={() => moveTask(col, c, task)}
                              style={{ fontSize:9, padding:'2px 6px', borderRadius:6, border:`1px solid ${COL_META[c].color}44`, background:`${COL_META[c].color}11`, color:COL_META[c].color, cursor:'pointer', fontFamily:'Outfit' }}>
                              → {c==='todo'?'Todo':c==='inprogress'?'Progress':'Done'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  {tasks[col].length === 0 && (
                    <div style={{ textAlign:'center', padding:'24px 12px', color:'var(--muted)', fontSize:12 }}>
                      Drop tasks here or click + to add
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}