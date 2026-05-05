import { useEffect, useState } from 'react';
import { teamService } from '../services';
import { Avatar, Spinner, PageHeader } from '../components/common';
import { useAuth } from '../context/AuthContext';

const COLS = ['todo','inprogress','review','done'];
const COL_META = {
  todo:       { label:'To Do',       color:'#4a6080', emoji:'📋' },
  inprogress: { label:'In Progress', color:'#00c8ff', emoji:'⚡' },
  review:     { label:'In Review',   color:'#b47aff', emoji:'👁' },
  done:       { label:'Done',        color:'#00ffaa', emoji:'✓'  },
};
const PRIORITIES = { high:'#ff5a5a', medium:'#ff8c42', low:'#00c8ff' };

function TaskCard({ task, members, onEdit, onDelete, onMove, col, dragStart }) {
  const assignee = members.find(m => m._id === task.assignee);
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && col !== 'done';
  return (
    <div className="kanban-card" draggable onDragStart={() => dragStart(task, col)}
      style={{ borderLeft:`3px solid ${PRIORITIES[task.priority]||'#4a6080'}` }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8, marginBottom:8 }}>
        <div style={{ fontSize:13, fontWeight:600, flex:1, lineHeight:1.4 }}>{task.title}</div>
        <div style={{ display:'flex', gap:4, flexShrink:0 }}>
          <button onClick={() => onEdit(task)} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:12, padding:2 }}>✎</button>
          <button onClick={() => onDelete(col, task.id)} style={{ background:'none', border:'none', color:'var(--muted)', cursor:'pointer', fontSize:12, padding:2, opacity:0.6 }}>✕</button>
        </div>
      </div>
      {task.description && <div style={{ fontSize:12, color:'var(--muted)', marginBottom:8, lineHeight:1.5 }}>{task.description}</div>}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:6 }}>
        <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
          <span style={{ fontSize:10, padding:'2px 7px', borderRadius:100, background:`${PRIORITIES[task.priority]||'#4a6080'}18`, color:PRIORITIES[task.priority]||'#4a6080', border:`1px solid ${PRIORITIES[task.priority]||'#4a6080'}33` }}>{task.priority||'medium'}</span>
          {task.dueDate && <span style={{ fontSize:10, color: isOverdue?'#ff5a5a':'var(--muted)' }}>{isOverdue?'⚠ ':''}{new Date(task.dueDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}</span>}
        </div>
        {assignee && (
          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
            <Avatar name={assignee.name} size="sm" index={0} />
            <span style={{ fontSize:11, color:'var(--muted)' }}>{assignee.name.split(' ')[0]}</span>
          </div>
        )}
      </div>
      <div style={{ display:'flex', gap:4, marginTop:8, flexWrap:'wrap' }}>
        {COLS.filter(c=>c!==col).map(c => (
          <button key={c} onClick={() => onMove(col, c, task)}
            style={{ fontSize:9, padding:'2px 7px', borderRadius:6, border:`1px solid ${COL_META[c].color}44`, background:`${COL_META[c].color}11`, color:COL_META[c].color, cursor:'pointer', fontFamily:'Outfit' }}>
            → {COL_META[c].label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TaskModal({ task, members, onSave, onClose }) {
  const [form, setForm] = useState(task || { title:'', description:'', priority:'medium', assignee:'', dueDate:'' });
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(4,7,15,0.85)', backdropFilter:'blur(8px)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div onClick={e=>e.stopPropagation()} className="glass anim-pop" style={{ width:'100%', maxWidth:480, borderRadius:20, padding:28 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <h3 style={{ fontWeight:800, fontSize:18 }}>{task?.id ? 'Edit Task' : 'New Task'}</h3>
          <button onClick={onClose} style={{ width:30, height:30, borderRadius:8, border:'1px solid var(--border2)', background:'transparent', color:'var(--muted)', cursor:'pointer' }}>✕</button>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {[
            { label:'Task Title', name:'title', placeholder:'What needs to be done?', required:true },
            { label:'Description', name:'description', placeholder:'More details...', textarea:true },
          ].map(f => (
            <div key={f.name}>
              <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>{f.label}</label>
              {f.textarea
                ? <textarea name={f.name} value={form[f.name]||''} onChange={handle} placeholder={f.placeholder} rows={3} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none', resize:'vertical' }} />
                : <input name={f.name} value={form[f.name]||''} onChange={handle} placeholder={f.placeholder} required={f.required} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }} />
              }
            </div>
          ))}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <div>
              <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Priority</label>
              <select name="priority" value={form.priority||'medium'} onChange={handle} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🔵 Low</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Due Date</label>
              <input name="dueDate" type="date" value={form.dueDate||''} onChange={handle} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }} />
            </div>
          </div>
          <div>
            <label style={{ fontSize:11, color:'var(--muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Assign To</label>
            <select name="assignee" value={form.assignee||''} onChange={handle} style={{ width:'100%', background:'rgba(8,13,26,0.8)', border:'1px solid var(--border2)', color:'var(--text)', borderRadius:10, padding:'11px 16px', fontFamily:'Outfit', fontSize:14, outline:'none' }}>
              <option value="">Unassigned</option>
              {members.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:20 }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => { if(form.title) { onSave(form); onClose(); } }}>
            {task?.id ? 'Update Task' : 'Add Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TaskDashboard() {
  const { user } = useAuth();
  const [myTeams, setMyTeams]       = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [tasks, setTasks]           = useState({ todo:[], inprogress:[], review:[], done:[] });
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editTask, setEditTask]     = useState(null);
  const [addingTo, setAddingTo]     = useState(null);
  const [drag, setDrag]             = useState({ task:null, from:null });
  const [activeFilter, setFilter]   = useState('all');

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
    const key = `collabx_tasks_v2_${selectedTeam._id}`;
    try { const s = localStorage.getItem(key); if (s) setTasks(JSON.parse(s)); else setTasks({ todo:[], inprogress:[], review:[], done:[] }); }
    catch { setTasks({ todo:[], inprogress:[], review:[], done:[] }); }
  }, [selectedTeam]);

  const save = (t) => { setTasks(t); if (selectedTeam) localStorage.setItem(`collabx_tasks_v2_${selectedTeam._id}`, JSON.stringify(t)); };

  const addTask = (col, form) => {
    const task = { ...form, id: Date.now().toString(), createdAt: new Date().toISOString() };
    save({ ...tasks, [col]: [...tasks[col], task] });
  };

  const updateTask = (form) => {
    const updated = {};
    COLS.forEach(c => { updated[c] = tasks[c].map(t => t.id === form.id ? { ...t, ...form } : t); });
    save(updated);
  };

  const deleteTask = (col, id) => save({ ...tasks, [col]: tasks[col].filter(t => t.id !== id) });

  const moveTask = (from, to, task) => save({ ...tasks, [from]: tasks[from].filter(t=>t.id!==task.id), [to]: [...tasks[to], task] });

  const onDrop = (col) => { if (drag.task && drag.from !== col) moveTask(drag.from, col, drag.task); setDrag({ task:null, from:null }); };

  const allTasks = Object.values(tasks).flat();
  const myTasks  = allTasks.filter(t => t.assignee === user?._id);
  const overdue  = allTasks.filter(t => t.dueDate && new Date(t.dueDate)<new Date() && !tasks.done.find(d=>d.id===t.id));
  const members  = selectedTeam?.members || [];

  const filterTasks = (col) => {
    if (activeFilter === 'mine') return tasks[col].filter(t => t.assignee === user?._id);
    if (activeFilter === 'overdue') return tasks[col].filter(t => t.dueDate && new Date(t.dueDate)<new Date() && col!=='done');
    if (activeFilter === 'high') return tasks[col].filter(t => t.priority === 'high');
    return tasks[col];
  };

  if (loading) return <div style={{ display:'flex', height:'100vh', alignItems:'center', justifyContent:'center' }}><Spinner size="lg" /></div>;

  if (myTeams.length === 0) return (
    <div style={{ padding:'36px 40px' }}>
      <PageHeader title="Task Dashboard" subtitle="Assign and track tasks across your team" />
      <div className="glass" style={{ borderRadius:20, padding:48, textAlign:'center', color:'var(--muted)' }}>
        <div style={{ fontSize:40, marginBottom:16 }}>📋</div>
        <div style={{ fontWeight:700, fontSize:16, color:'var(--text)', marginBottom:8 }}>No teams yet</div>
        <div>Join or create a team to start managing tasks.</div>
      </div>
    </div>
  );

  const donePct = allTasks.length > 0 ? Math.round((tasks.done.length / allTasks.length) * 100) : 0;

  return (
    <div style={{ padding:'36px 40px', maxWidth:1200, height:'100vh', display:'flex', flexDirection:'column' }}>
      <PageHeader title="Task Dashboard" subtitle="Assign, track and complete tasks with your team" />

      {/* Team selector + stats */}
      <div className="glass anim-fade-up" style={{ borderRadius:16, padding:'16px 20px', marginBottom:16, display:'flex', gap:16, alignItems:'center', flexWrap:'wrap' }}>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {myTeams.map(t => (
            <button key={t._id} onClick={()=>setSelectedTeam(t)}
              style={{ padding:'7px 16px', borderRadius:10, border:`1px solid ${selectedTeam?._id===t._id?'rgba(0,200,255,0.4)':'var(--border2)'}`, background: selectedTeam?._id===t._id?'rgba(0,200,255,0.1)':'transparent', color: selectedTeam?._id===t._id?'var(--accent)':'var(--muted)', cursor:'pointer', fontFamily:'Outfit', fontSize:13, fontWeight:600, transition:'all 0.2s' }}>
              {t.name}
            </button>
          ))}
        </div>
        <div style={{ display:'flex', gap:16, fontSize:12, color:'var(--muted)', marginLeft:'auto', alignItems:'center', flexWrap:'wrap' }}>
          {[
            { label:'Total', value:allTasks.length, color:'var(--text)' },
            { label:'Mine', value:myTasks.length, color:'#00c8ff' },
            { label:'Overdue', value:overdue.length, color:overdue.length>0?'#ff5a5a':'var(--muted)' },
            { label:'Done', value:`${donePct}%`, color:'#00ffaa' },
          ].map(s => (
            <div key={s.label} style={{ textAlign:'center' }}>
              <div style={{ fontWeight:700, color:s.color, fontSize:16 }}>{s.value}</div>
              <div>{s.label}</div>
            </div>
          ))}
          {/* Progress */}
          <div style={{ width:80 }}>
            <div style={{ height:4, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
              <div style={{ width:`${donePct}%`, height:'100%', background:'linear-gradient(90deg,#00c8ff,#00ffaa)', borderRadius:99, transition:'width 0.6s' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:6, marginBottom:14 }}>
        {[['all','All Tasks'],['mine','My Tasks'],['high','High Priority'],['overdue','Overdue']].map(([v,l]) => (
          <button key={v} onClick={()=>setFilter(v)}
            style={{ padding:'6px 14px', borderRadius:100, border:`1px solid ${activeFilter===v?'rgba(0,200,255,0.4)':'var(--border2)'}`, background: activeFilter===v?'rgba(0,200,255,0.1)':'transparent', color: activeFilter===v?'var(--accent)':'var(--muted)', cursor:'pointer', fontSize:12, fontFamily:'Outfit', fontWeight:500, transition:'all 0.2s' }}>
            {l}
          </button>
        ))}
        <button className="btn-primary" style={{ marginLeft:'auto', padding:'6px 16px', fontSize:12 }} onClick={() => { setEditTask(null); setShowModal(true); }}>+ New Task</button>
      </div>

      {/* Kanban */}
      <div style={{ display:'flex', gap:14, flex:1, overflow:'hidden' }}>
        {COLS.map(col => (
          <div key={col} className="kanban-col" style={{ borderTop:`3px solid ${COL_META[col].color}`, display:'flex', flexDirection:'column' }}
            onDragOver={e=>e.preventDefault()} onDrop={()=>onDrop(col)}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:14 }}>{COL_META[col].emoji}</span>
                <span style={{ fontSize:13, fontWeight:700, color:COL_META[col].color }}>{COL_META[col].label}</span>
                <span style={{ fontSize:11, background:'rgba(255,255,255,0.06)', padding:'2px 7px', borderRadius:100, color:'var(--muted)' }}>{filterTasks(col).length}</span>
              </div>
              <button onClick={()=>setAddingTo(addingTo===col?null:col)} style={{ width:22, height:22, borderRadius:6, border:'1px solid var(--border2)', background:'transparent', color:'var(--muted)', cursor:'pointer', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center' }}>+</button>
            </div>
            {addingTo===col && (
              <div style={{ marginBottom:10 }}>
                <input autoFocus placeholder="Task title… (Enter)" onKeyDown={e=>{ if(e.key==='Enter'&&e.target.value.trim()){addTask(col,{title:e.target.value.trim(),priority:'medium'});setAddingTo(null);} if(e.key==='Escape')setAddingTo(null); }}
                  style={{ width:'100%', background:'rgba(8,13,26,0.9)', border:'1px solid var(--accent)', color:'var(--text)', borderRadius:10, padding:'9px 12px', fontFamily:'Outfit', fontSize:13, outline:'none', marginBottom:6 }} />
                <button onClick={()=>setAddingTo(null)} style={{ fontSize:11, color:'var(--muted)', background:'none', border:'none', cursor:'pointer', fontFamily:'Outfit' }}>Cancel</button>
              </div>
            )}
            <div style={{ overflowY:'auto', flex:1 }}>
              {filterTasks(col).map(task => (
                <TaskCard key={task.id} task={task} col={col} members={members}
                  onEdit={t=>{setEditTask(t);setShowModal(true);}}
                  onDelete={deleteTask} onMove={moveTask}
                  dragStart={(t,c)=>setDrag({task:t,from:c})} />
              ))}
              {filterTasks(col).length===0 && <div style={{ textAlign:'center', padding:'20px 12px', color:'var(--muted)', fontSize:12 }}>Drop here</div>}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <TaskModal
          task={editTask}
          members={members}
          onSave={form => editTask ? updateTask({...editTask,...form}) : addTask(COLS[0], form)}
          onClose={()=>{ setShowModal(false); setEditTask(null); }}
        />
      )}
    </div>
  );
}
