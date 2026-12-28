import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../common';

export default function ProtectedRoute({ children }) {
  const { user, loading, sessionError, restoreSession } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-900">
        <Spinner size="lg" />
      </div>
    );
  }

  if(sessionError)return <main style={{minHeight:'100dvh',display:'grid',placeItems:'center',padding:24}}><section className="cx-panel" style={{maxWidth:460,textAlign:'center'}}><h1 style={{fontSize:22,fontWeight:650}}>Connection unavailable</h1><p role="alert" style={{color:'var(--muted)',margin:'12px 0 20px'}}>{sessionError}</p><button className="btn-primary" onClick={restoreSession}>Retry connection</button></section></main>;
  return user ? children : <Navigate to="/login" replace />;
}
