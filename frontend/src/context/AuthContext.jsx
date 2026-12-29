import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  const [sessionError,setSessionError]=useState('');
  // A transient network failure must not destroy a valid stored session.
  const restoreSession=useCallback(async()=>{
    setLoading(true);setSessionError('');
    const token = localStorage.getItem('collabx_token');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      try{const res=await api.get('/auth/me');setUser(res.data)}catch(e){
        if(e.response?.status===401){localStorage.removeItem('collabx_token');delete api.defaults.headers.common['Authorization'];setUser(null)}
        else setSessionError('Connection unavailable. Your session is still saved.');
      }finally{setLoading(false)}
    } else {
      setLoading(false);
    }
  }, []);
  useEffect(()=>{restoreSession()},[restoreSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, ...userData } = res.data;
    localStorage.setItem('collabx_token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setSessionError('');setUser(userData);
    return userData;
  };

  const startDemo = async () => {
    const res = await api.post('/auth/demo', {}, {timeout:60000});
    const {token,...userData}=res.data;
    localStorage.setItem('collabx_token',token);
    api.defaults.headers.common['Authorization']=`Bearer ${token}`;
    setSessionError('');setUser(userData);
    return userData;
  };

  const register = async (name, email, password, college) => {
    const res = await api.post('/auth/register', { name, email, password, college });
    const { token, ...userData } = res.data;
    localStorage.setItem('collabx_token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch(e) { if(e.response?.status!==401) throw e; }
    localStorage.removeItem('collabx_token');
    delete api.defaults.headers.common['Authorization'];
    setSessionError('');setUser(null);
  };

  const updateUser = (data) => setUser(prev => ({ ...prev, ...data }));

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, restoreSession, login, startDemo, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
