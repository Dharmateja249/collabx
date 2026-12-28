import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Alert } from '../../components/common';

export default function Login() {
  const [form, setForm] = useState({ email:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); navigate('/dashboard'); }
    catch(err) { setError(err.response?.data?.message || 'Login failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="mesh-bg" style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      {/* Glow orbs */}
      <div style={{ position:'fixed', top:'20%', left:'15%', width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle,rgba(0,200,255,0.06),transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'fixed', bottom:'20%', right:'15%', width:300, height:300, borderRadius:'50%', background:'radial-gradient(circle,rgba(180,122,255,0.06),transparent 70%)', pointerEvents:'none' }} />

      <div style={{ width:'100%', maxWidth:420 }}>
        {/* Logo */}
        <div className="anim-fade-up" style={{ textAlign:'center', marginBottom:36 }}>
          <div style={{ fontSize:40, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1, marginBottom:8 }}>
            <span style={{ background:'linear-gradient(135deg,#00c8ff,#0077ff)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Collab</span>
            <span style={{ color:'var(--text)' }}>X</span>
          </div>
          <div style={{ fontSize:13, color:'var(--muted)', letterSpacing:'0.08em' }}>HACKATHON · TEAM-UP PLATFORM</div>
        </div>

        <div className="glass anim-fade-up d1" style={{ borderRadius:24, padding:36 }}>
          <h2 style={{ fontSize:22, fontWeight:800, marginBottom:6, letterSpacing:'-0.02em' }}>Welcome back</h2>
          <p style={{ fontSize:14, color:'var(--muted)', marginBottom:28 }}>Sign in to continue building</p>

          <Alert type="error" message={error} />

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div>
              <label htmlFor="login-email" style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Email</label>
              <input id="login-email" autoComplete="email" name="email" type="email" value={form.email} onChange={handle} placeholder="you@example.com" required className="input-field" />
            </div>
            <div>
              <label htmlFor="login-password" style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em', display:'block', marginBottom:6 }}>Password</label>
              <input id="login-password" autoComplete="current-password" name="password" type="password" value={form.password} onChange={handle} placeholder="••••••••" required className="input-field" />
            </div>
            <button type="submit" className="btn-primary" disabled={loading} style={{ width:'100%', padding:'13px', fontSize:15, marginTop:8 }}>
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>

          <p style={{ textAlign:'center', fontSize:13, color:'var(--muted)', marginTop:20 }}>
            New to CollabX?{' '}
            <Link to="/register" style={{ color:'var(--accent)', textDecoration:'none', fontWeight:600 }}>Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}