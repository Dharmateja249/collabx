import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Alert } from '../../components/common';

export default function Register() {
  const [form, setForm] = useState({ name:'', email:'', password:'', college:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) { setError('Password must be at least 8 characters and at most 72 UTF-8 bytes'); return; }
    setError(''); setLoading(true);
    try { await register(form.name, form.email, form.password, form.college); navigate('/portfolio'); }
    catch(err) { setError(err.response?.data?.message || 'Registration failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="mesh-bg" style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ position:'fixed', top:'20%', right:'15%', width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle,rgba(180,122,255,0.06),transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'fixed', bottom:'20%', left:'15%', width:300, height:300, borderRadius:'50%', background:'radial-gradient(circle,rgba(0,255,170,0.05),transparent 70%)', pointerEvents:'none' }} />

      <div style={{ width:'100%', maxWidth:420 }}>
        <div className="anim-fade-up" style={{ textAlign:'center', marginBottom:36 }}>
          <div style={{ fontSize:40, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1, marginBottom:8 }}>
            <span style={{ background:'linear-gradient(135deg,#00c8ff,#0077ff)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Collab</span>
            <span style={{ color:'var(--text)' }}>X</span>
          </div>
          <div style={{ fontSize:13, color:'var(--muted)', letterSpacing:'0.08em' }}>HACKATHON · TEAM-UP PLATFORM</div>
        </div>

        <div className="glass anim-fade-up d1" style={{ borderRadius:24, padding:36 }}>
          <h2 style={{ fontSize:22, fontWeight:800, marginBottom:6, letterSpacing:'-0.02em' }}>Join CollabX</h2>
          <p style={{ fontSize:14, color:'var(--muted)', marginBottom:28 }}>Find your hackathon team today</p>

          <Alert type="error" message={error} />

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {[
              { label:'Full Name', name:'name', type:'text', placeholder:'e.g john doe', required:true },
              { label:'Email', name:'email', type:'email', placeholder:'you@example.com', required:true },
              { label:'Password', name:'password', type:'password', placeholder:'Min 8 characters', required:true },
              { label:'College (optional)', name:'college', type:'text', placeholder:'e.g.MIT' },
            ].map(f => (
              <div key={f.name}>
                <label htmlFor={'register-'+f.name} style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>{f.label}</label>
                <input id={'register-'+f.name} autoComplete={f.name==='password'?'new-password':f.name==='college'?'organization':f.name} name={f.name} type={f.type} value={form[f.name]} onChange={handle} placeholder={f.placeholder} required={f.required} className="input-field" />
              </div>
            ))}
            <button type="submit" className="btn-primary" disabled={loading} style={{ width:'100%', padding:'13px', fontSize:15, marginTop:8 }}>
              {loading ? 'Creating account…' : 'Create Account →'}
            </button>
          </form>

          <p style={{ textAlign:'center', fontSize:13, color:'var(--muted)', marginTop:20 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color:'var(--accent)', textDecoration:'none', fontWeight:600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}