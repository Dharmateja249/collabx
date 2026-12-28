/*import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { teamService } from '../../services';
import { Card, Button, Badge, Avatar, SkillTag, Spinner, Alert } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function TeamDetail() {
  const { id }   = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [team, setTeam]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState('chat');
  const [messages, setMessages] = useState([]);
  const [msg, setMsg]           = useState('');
  const [error, setError]       = useState('');
  const socketRef               = useRef(null);
  const chatEndRef              = useRef(null);

  const isMember = team?.members?.some(m => m._id === user?._id);
  const isLeader = team?.leader?._id === user?._id;

  // Load team + chat history
  useEffect(() => {
    Promise.all([teamService.getById(id), teamService.getChatHistory(id)])
      .then(([tRes, cRes]) => {
        setTeam(tRes.data);
        setMessages(cRes.data.map(m => ({
          senderId:   m.sender?._id,
          senderName: m.sender?.name || 'Member',
          message:    m.message,
          sentAt:     m.sentAt,
        })));
      })
      .catch(() => setError('Failed to load team'))
      .finally(() => setLoading(false));
  }, [id]);

  // Socket.io setup
  useEffect(() => {
    if (!isMember) return;
    const socket = io('http://localhost:5000');
    socketRef.current = socket;

    socket.on('connect',()=>socket.emit('join_team',id));
    socket.on('receive_message', (data) => {
      setMessages(prev => [...prev, data]);
    });

    return () => {
      socket.emit('leave_team', id);
      socket.disconnect();
    };
  }, [id, isMember]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!msg.trim() || !socketRef.current) return;
    socketRef.current.emit('send_message', {
      teamId:     id,
      senderId:   user._id,
      senderName: user.name,
      message:    msg.trim(),
    });
    setMsg('');
  };

  const handleRequest = async (requestId, action) => {
    try {
      await teamService.handleRequest(id, requestId, action);
      const tRes = await teamService.getById(id);
      setTeam(tRes.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><Spinner size="lg" /></div>;
  if (!team)   return <div className="p-8 text-slate-400">Team not found.</div>;

  return (
    <div className="p-8 max-w-4xl">
      <button onClick={() => navigate('/teams')} className="text-slate-500 text-sm hover:text-cyan-400 mb-6 inline-block">← Back to Teams</button>
      <Alert type="error" message={error} />

      {/* Header /}/*
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">{team.name}</h1>
          <p className="text-slate-400 text-sm mt-1">{team.hackathonId?.title}</p>
        </div>
        <Badge color={team.isOpen ? 'green' : 'muted'}>{team.isOpen ? 'Recruiting' : 'Full'}</Badge>
      </div>

      {/* Stats /}/*
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Members',        value: `${team.members?.length} / ${team.hackathonId?.teamSize?.max || 5}` },
          { label: 'Pending Requests', value: team.joinRequests?.filter(r => r.status === 'pending').length },
          { label: 'Required Skills', value: team.requiredSkills?.length || 0 },
        ].map(s => (
          <Card key={s.label}>
            <div className="text-xl font-bold text-cyan-400">{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Tabs /}/*
      <div className="flex gap-2 mb-5">
        {[
          { key: 'chat',     label: '💬 Team Chat' },
          { key: 'members',  label: '👥 Members' },
          ...(isLeader ? [{ key: 'requests', label: `📥 Requests (${team.joinRequests?.filter(r=>r.status==='pending').length})` }] : []),
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-cyan-400/15 text-cyan-400 border border-cyan-400/40' : 'text-slate-400 border border-slate-700 hover:border-slate-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Chat }/*
      {tab === 'chat' && (
        <Card className="p-0 overflow-hidden">
          {!isMember ? (
            <div className="p-8 text-center text-slate-500">Join the team to access team chat.</div>
          ) : (
            <>
              <div className="h-72 overflow-y-auto p-4 flex flex-col gap-3">
                {messages.length === 0 && (
                  <div className="text-center text-slate-600 text-sm mt-8">No messages yet. Say hi! 👋</div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-2.5 ${m.senderId === user._id ? 'flex-row-reverse' : ''}`}>
                    <Avatar name={m.senderName} size="sm" color={m.senderId === user._id ? 'purple' : 'cyan'} />
                    <div className={`max-w-xs ${m.senderId === user._id ? 'items-end' : 'items-start'} flex flex-col`}>
                      {m.senderId !== user._id && (
                        <span className="text-xs text-slate-500 mb-1">{m.senderName}</span>
                      )}
                      <div className={`px-3 py-2 rounded-xl text-sm ${m.senderId === user._id
                          ? 'bg-cyan-400/20 border border-cyan-400/30 rounded-tr-sm'
                          : 'bg-slate-700/60 border border-slate-700 rounded-tl-sm'}`}>
                        {m.message}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="border-t border-slate-700 p-3 flex gap-2">
                <input
                  value={msg}
                  onChange={e => setMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Message your team..."
                  className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400"
                />
                <Button onClick={sendMessage}>Send</Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Tab: Members *//*
      {tab === 'members' && (
        <div className="flex flex-col gap-3">
          {team.members?.map(m => (
            <Card key={m._id} className="flex items-center gap-4">
              <Avatar name={m.name} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{m.name}</span>
                  {m._id === team.leader?._id && <Badge color="orange">Leader</Badge>}
                </div>
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {m.skills?.map(s => <SkillTag key={s} skill={s} />)}
                </div>
              </div>
              <Badge color={m.availability === 'available' ? 'green' : 'muted'}>{m.availability}</Badge>
            </Card>
          ))}
        </div>
      )}

      {/* Tab: Join Requests (leader only) *//*
      {tab === 'requests' && isLeader && (
        <div className="flex flex-col gap-3">
          {team.joinRequests?.filter(r => r.status === 'pending').length === 0 && (
            <div className="text-center text-slate-500 py-10">No pending requests.</div>
          )}
          {team.joinRequests?.filter(r => r.status === 'pending').map(r => (
            <Card key={r._id} className="flex items-center gap-4">
              <Avatar name={r.user?.name} />
              <div className="flex-1">
                <div className="font-semibold">{r.user?.name}</div>
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  {r.user?.skills?.map(s => <SkillTag key={s} skill={s} />)}
                </div>
                {r.message && <div className="text-xs text-slate-400 mt-1.5 italic">"{r.message}"</div>}
              </div>
              <div className="flex gap-2">
                <Button variant="success" onClick={() => handleRequest(r._id, 'accept')}>Accept</Button>
                <Button variant="danger"  onClick={() => handleRequest(r._id, 'reject')}>Reject</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
*/
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { teamService } from '../../services';
import { Card, Button, Badge, Avatar, SkillTag, Spinner, Alert } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function TeamDetail() {
  const { id }   = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [team, setTeam]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState('chat');
  const [messages, setMessages] = useState([]);
  const [msg, setMsg]           = useState('');
  const [error, setError]       = useState('');
  const socketRef               = useRef(null);
  const chatEndRef              = useRef(null);

  const isMember = team?.members?.some(m => m._id === user?._id);
  const isLeader = team?.leader?._id === user?._id;

  // Load team + chat history
  useEffect(() => {
    Promise.all([teamService.getById(id), teamService.getChatHistory(id)])
      .then(([tRes, cRes]) => {
        setTeam(tRes.data);
        setMessages(cRes.data.map(m => ({
          senderId:   m.sender?._id,
          senderName: m.sender?.name || 'Member',
          message:    m.message,
          sentAt:     m.sentAt,
        })));
      })
      .catch(() => setError('Failed to load team'))
      .finally(() => setLoading(false));
  }, [id]);

  // Socket.io setup
  useEffect(() => {
    if (!isMember) return;
    const socket = io(process.env.REACT_APP_SOCKET_URL || window.location.origin, { auth: { token: localStorage.getItem('collabx_token') } });
    socketRef.current = socket;

    socket.emit('join_team', id);
    socket.on('receive_message', (data) => {
      setMessages(prev => [...prev, data]);
    });

    return () => {
      socket.emit('leave_team', id);
      socket.disconnect();
    };
  }, [id, isMember]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!msg.trim() || !socketRef.current) return;
    socketRef.current.emit('send_message', {
      teamId:     id,
      senderId:   user._id,
      senderName: user.name,
      message:    msg.trim(),
    });
    setMsg('');
  };

  const handleRequest = async (requestId, action) => {
    try {
      await teamService.handleRequest(id, requestId, action);
      const tRes = await teamService.getById(id);
      setTeam(tRes.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><Spinner size="lg" /></div>;
  if (!team)   return <div className="p-8 text-slate-400">Team not found.</div>;

  return (
    <div className="p-8 max-w-4xl">
      <button onClick={() => navigate('/teams')} className="text-slate-500 text-sm hover:text-cyan-400 mb-6 inline-block">← Back to Teams</button>
      <Alert type="error" message={error} />

      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">{team.name}</h1>
          <p className="text-slate-400 text-sm mt-1">{team.hackathonId?.title}</p>
        </div>
        <Badge color={team.isOpen ? 'green' : 'muted'}>{team.isOpen ? 'Recruiting' : 'Full'}</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Members',        value: `${team.members?.length} / ${team.hackathonId?.teamSize?.max || 5}` },
          { label: 'Pending Requests', value: team.joinRequests?.filter(r => r.status === 'pending').length },
          { label: 'Required Skills', value: team.requiredSkills?.length || 0 },
        ].map(s => (
          <Card key={s.label}>
            <div className="text-xl font-bold text-cyan-400">{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {[
          { key: 'chat',     label: '💬 Team Chat' },
          { key: 'members',  label: '👥 Members' },
          ...(isLeader ? [{ key: 'requests', label: `📥 Requests (${team.joinRequests?.filter(r=>r.status==='pending').length})` }] : []),
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-cyan-400/15 text-cyan-400 border border-cyan-400/40' : 'text-slate-400 border border-slate-700 hover:border-slate-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Chat */}
      {tab === 'chat' && (
        <Card className="p-0 overflow-hidden">
          {!isMember ? (
            <div className="p-8 text-center text-slate-500">Join the team to access team chat.</div>
          ) : (
            <>
              <div className="h-72 overflow-y-auto p-4 flex flex-col gap-3">
                {messages.length === 0 && (
                  <div className="text-center text-slate-600 text-sm mt-8">No messages yet. Say hi! 👋</div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-2.5 ${m.senderId === user._id ? 'flex-row-reverse' : ''}`}>
                    <Avatar name={m.senderName} size="sm" color={m.senderId === user._id ? 'purple' : 'cyan'} />
                    <div className={`max-w-xs ${m.senderId === user._id ? 'items-end' : 'items-start'} flex flex-col`}>
                      {m.senderId !== user._id && (
                        <span className="text-xs text-slate-500 mb-1">{m.senderName}</span>
                      )}
                      <div className={`px-3 py-2 rounded-xl text-sm ${m.senderId === user._id
                          ? 'bg-cyan-400/20 border border-cyan-400/30 rounded-tr-sm'
                          : 'bg-slate-700/60 border border-slate-700 rounded-tl-sm'}`}>
                        {m.message}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="border-t border-slate-700 p-3 flex gap-2">
                <input
                  value={msg}
                  onChange={e => setMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Message your team..."
                  className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400"
                />
                <Button onClick={sendMessage}>Send</Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Tab: Members */}
      {tab === 'members' && (
        <div className="flex flex-col gap-3">
          {team.members?.map(m => (
            <Card key={m._id} className="flex items-center gap-4">
              <Avatar name={m.name} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{m.name}</span>
                  {m._id === team.leader?._id && <Badge color="orange">Leader</Badge>}
                </div>
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {m.skills?.map(s => <SkillTag key={s} skill={s} />)}
                </div>
              </div>
              <Badge color={m.availability === 'available' ? 'green' : 'muted'}>{m.availability}</Badge>
            </Card>
          ))}
        </div>
      )}

      {/* Tab: Join Requests (leader only) */}
      {tab === 'requests' && isLeader && (
        <div className="flex flex-col gap-3">
          {team.joinRequests?.filter(r => r.status === 'pending').length === 0 && (
            <div className="text-center text-slate-500 py-10">No pending requests.</div>
          )}
          {team.joinRequests?.filter(r => r.status === 'pending').map(r => (
            <Card key={r._id} className="flex items-center gap-4">
              <Avatar name={r.user?.name} />
              <div className="flex-1">
                <div className="font-semibold">{r.user?.name}</div>
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  {r.user?.skills?.map(s => <SkillTag key={s} skill={s} />)}
                </div>
                {r.message && <div className="text-xs text-slate-400 mt-1.5 italic">"{r.message}"</div>}
              </div>
              <div className="flex gap-2">
                <Button variant="success" onClick={() => handleRequest(r._id, 'accept')}>Accept</Button>
                <Button variant="danger"  onClick={() => handleRequest(r._id, 'reject')}>Reject</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
