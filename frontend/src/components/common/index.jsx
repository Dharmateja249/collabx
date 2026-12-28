import {useId} from 'react';
import Icon from './Icon';
export const Spinner = ({ size = 'md' }) => {
  const s = size === 'sm' ? 20 : size === 'lg' ? 44 : 30;
  return (
    <div style={{ width: s, height: s, position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid rgba(0,200,255,0.15)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid transparent', borderTopColor: 'var(--accent)', animation: 'spin-slow 0.8s linear infinite' }} />
    </div>
  );
};

export const Button = ({ children, variant = 'primary', className = '', loading = false, style = {}, ...props }) => {
  if (variant === 'danger') return (
    <button disabled={loading} style={{ background:'rgba(255,79,80,0.12)',color:'#ff5a5a',border:'1px solid rgba(255,79,80,0.3)',borderRadius:10,padding:'9px 18px',fontSize:13,fontFamily:'Outfit',cursor:'pointer',transition:'all 0.2s',fontWeight:600,...style }} {...props}>
      {loading ? <Spinner size="sm" /> : children}
    </button>
  );
  if (variant === 'success') return (
    <button disabled={loading} style={{ background:'rgba(0,255,170,0.1)',color:'#00ffaa',border:'1px solid rgba(0,255,170,0.3)',borderRadius:10,padding:'9px 18px',fontSize:13,fontFamily:'Outfit',cursor:'pointer',transition:'all 0.2s',fontWeight:600,...style }} {...props}>
      {loading ? <Spinner size="sm" /> : children}
    </button>
  );
  return (
    <button className={`${variant === 'primary' ? 'btn-primary' : 'btn-ghost'} ${className}`} disabled={loading} style={style} {...props}>
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
};

export const Input = ({ label, error, className = '', ...props }) => {const autoId=useId(),id=props.id||autoId;return (
  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
    {label && <label htmlFor={id} style={{ fontSize:12, color:'var(--muted)', fontWeight:600, letterSpacing:'0.04em', textTransform:'uppercase' }}>{label}</label>}
    <input className={`input-field ${className}`} {...props} id={id} aria-invalid={Boolean(error)} />
    {error && <span style={{ fontSize:12, color:'#ff5a5a' }}>{error}</span>}
  </div>
);};

export const Card = ({ children, className = '', hover = false, onClick, style = {} }) => (
  <div onClick={onClick} role={onClick?'button':undefined} tabIndex={onClick?0:undefined} onKeyDown={onClick?e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onClick(e)}}:undefined} className={`glass ${hover ? 'glass-hover' : ''} ${className}`} style={{ borderRadius:16, padding:20, ...style }}>
    {children}
  </div>
);

export const Badge = ({ children, color = 'cyan' }) => (
  <span className={`badge badge-${color}`}>{children}</span>
);

const AVATAR_COLORS = [['#00c8ff','#0077ff'],['#00ffaa','#00c8ff'],['#b47aff','#ff4f9a'],['#ff8c42','#ff4f9a']];
export const Avatar = ({ name = '?', size = 'md', index = 0 }) => {
  const initials = (name||'?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
  const [c1, c2] = AVATAR_COLORS[index % AVATAR_COLORS.length];
  const sz = size==='sm'?32:size==='lg'?56:size==='xl'?80:40;
  const fs = size==='sm'?11:size==='lg'?18:size==='xl'?26:14;
  return (
    <div style={{ width:sz,height:sz,borderRadius:'50%',flexShrink:0,background:`linear-gradient(135deg,${c1}22,${c2}22)`,border:`2px solid ${c1}55`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:fs,fontWeight:700,color:c1,fontFamily:'JetBrains Mono,monospace' }}>
      {initials}
    </div>
  );
};

export const Alert = ({ type = 'error', message }) => {
  if (!message) return null;
  const styles = { error:{bg:'rgba(255,90,90,0.08)',border:'rgba(255,90,90,0.25)',color:'#ff7a7a'}, success:{bg:'rgba(0,255,170,0.08)',border:'rgba(0,255,170,0.25)',color:'#00ffaa'}, info:{bg:'rgba(0,200,255,0.08)',border:'rgba(0,200,255,0.25)',color:'#00c8ff'} };
  const s = styles[type];
  return <div role={type==='error'?'alert':'status'} style={{ background:s.bg, border:`1px solid ${s.border}`, color:s.color, borderRadius:10, padding:'12px 16px', fontSize:13, marginBottom:12 }}>{message}</div>;
};

export const SkillTag = ({ skill, onRemove }) => (
  <span className="tag-skill">
    {skill}
    {onRemove && <button onClick={onRemove} style={{ background:'none',border:'none',color:'inherit',cursor:'pointer',padding:'0 0 0 4px',fontSize:10,opacity:0.7 }}>✕</button>}
  </span>
);

export const EmptyState = ({ icon = '📭', title, subtitle, action }) => (
  <div style={{ textAlign:'center', padding:'48px 24px', color:'var(--muted)' }}>
    <div style={{ fontSize:40, marginBottom:12 }}>{icon}</div>
    <div style={{ fontWeight:600, color:'var(--text)', opacity:0.6, fontSize:15, marginBottom:6 }}>{title}</div>
    {subtitle && <div style={{ fontSize:13, marginBottom:16 }}>{subtitle}</div>}
    {action}
  </div>
);

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="page-heading" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28, gap:12, flexWrap:'wrap' }}>
    <div>
      <h1 className="anim-fade-up" style={{ fontSize:26, fontWeight:800, letterSpacing:'-0.02em' }}>{title}</h1>
      {subtitle && <p className="anim-fade-up d1" style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>{subtitle}</p>}
    </div>
    {action && <div className="anim-fade-up d2">{action}</div>}
  </div>
);

export const StatCard = ({ label, value, color = '#00c8ff', icon, delay = '' }) => (
  <div className={`glass anim-fade-up ${delay}`} style={{ borderRadius:16, padding:'20px 22px', position:'relative', overflow:'hidden', flex:1 }}>
    <div style={{ position:'absolute', top:-20, right:-20, width:80, height:80, borderRadius:'50%', background:color, opacity:0.06 }} />
    {icon && <div style={{ fontSize:20, marginBottom:10 }}>{icon}</div>}
    <div style={{ fontSize:28, fontWeight:800, color, fontVariantNumeric:'tabular-nums' }}>{value}</div>
    <div style={{ fontSize:12, color:'var(--muted)', marginTop:4, fontWeight:500 }}>{label}</div>
  </div>
);

export const ProgressBar = ({ value, max, color = 'var(--accent)' }) => (
  <div className="progress-bar">
    <div className="progress-fill" style={{ width:`${Math.min(100,(value/(max||1))*100)}%`, background:color }} />
  </div>
);