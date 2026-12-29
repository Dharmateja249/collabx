import './TeamDetail.css';
import Icon from '../../components/common/Icon';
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
  const [chatReady,setChatReady]=useState(false);
  const [msg, setMsg]           = useState('');
  const [error, setError]       = useState('');
  const socketRef               = useRef(null);
  const chatEndRef              = useRef(null);

  const isMember = team?.members?.some(m => m._id === user?._id);
  const isLeader = isMember && team?.leader?._id === user?._id;

  // Load team + chat history
  useEffect(() => {
    teamService.getById(id)
      .then(async tRes => {
        setTeam(tRes.data);
        if(!tRes.data.members?.some(m=>m._id===user?._id)){setMessages([]);return;}
        const cRes=await teamService.getChatHistory(id);
        setMessages(cRes.data.map(m => ({
          senderId:   m.sender?._id,
          senderName: m.sender?.name || 'Member',
          message:    m.message,
          sentAt:     m.sentAt,
        })));
      })
      .catch(() => setError('Failed to load team'))
      .finally(() => setLoading(false));
  }, [id,user?._id]);

  // Socket.io setup
  useEffect(() => {
    if (!isMember) return;
    const socket = io(process.env.REACT_APP_SOCKET_URL || window.location.origin, { auth: { token: localStorage.getItem('collabx_token') }, transports: ['websocket','polling'], tryAllTransports: true });
    socketRef.current = socket;

    socket.on('connect',()=>socket.emit('join_team',id,response=>setChatReady(Boolean(response?.ok))));
    socket.on('disconnect',()=>setChatReady(false));
    socket.on('receive_message', (data) => {
      if(data.teamId===id)setMessages(prev => [...prev, data]);
    });

    return () => {
      socket.emit('leave_team', id);
      socket.disconnect();
      setChatReady(false);
    };
  }, [id, isMember]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!msg.trim() || !socketRef.current || !chatReady) return;
    const outgoing=msg.trim();
    socketRef.current.timeout(5000).emit('send_message',{teamId:id,message:outgoing},(err,response)=>{
      if(err||!response?.ok){setError(response?.error||'Unable to send message. Try again.');return;}
      setMsg(current=>current.trim()===outgoing?'':current);setError('');
    });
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

  async function leave(){
    if(!window.confirm(isLeader?'Archive this team and leave? Existing showcase projects are preserved.':'Leave this team?'))return;
    try{await teamService.leave(id);navigate('/teams')}catch(e){setError(e.response?.data?.message||'Unable to leave team')}
  }
  async function transfer(userId){
    if(!window.confirm('Transfer leadership to this member?'))return;
    try{await teamService.transfer(id,userId);setTeam((await teamService.getById(id)).data);setTab('members')}catch(e){setError(e.response?.data?.message||'Unable to transfer leadership')}
  }
  if (loading) return <div className="flex h-full items-center justify-center"><Spinner size="lg" /></div>;
  if (!team)   return <div className="p-8 text-slate-400">Team not found.</div>;

  return (
    <div className="cx-team-detail">
      <button onClick={() => navigate('/teams')} className="cx-team-back">← Back to Teams</button>
      <Alert type="error" message={error} />

      {/* Header */}
      <div className="cx-team-hero">
        <div className="cx-team-title"><span className="cx-team-emblem"><Icon name="users" size={25}/></span><div><div className="cx-overline">TEAM WORKSPACE</div>
          <h1 className="text-2xl font-bold">{team.name}</h1>
          <p className="text-slate-400 text-sm mt-1">{team.hackathonId?.title}</p></div>
        </div>
        {isMember&&<Button variant="danger" onClick={leave}>{isLeader&&team.members.length===1?'Archive and leave':'Leave team'}</Button>}
        <Badge color={team.isOpen ? 'green' : 'muted'}>{team.archivedAt?'Archived':team.isOpen?'Recruiting':'Full'}</Badge>
      </div>

      {/* Stats */}
      <div className="cx-team-stat-grid">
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
      <div className="cx-team-tabs">
        {[
          { key: 'chat',     label: 'Team Chat' },
          { key: 'members',  label: 'Members' },
          ...(isLeader ? [{ key: 'requests', label: `Requests (${team.joinRequests?.filter(r=>r.status==='pending').length})` }] : []),
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            aria-pressed={tab===t.key} className={tab===t.key?'selected':''}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Chat */}
      {tab === 'chat' && (
        <Card className="cx-chat-panel" style={{padding:0}}><header className="cx-chat-header"><div><h2>Team conversation</h2><p>Keep your team aligned in real time.</p></div>{isMember&&<span className="cx-chat-status"><span className={chatReady?'cx-live-dot':'cx-chat-offline'}/>{chatReady?'Connected':'Connecting…'}</span>}</header>
          {!isMember ? (
            <div className="p-8 text-center text-slate-500">Join the team to access team chat.</div>
          ) : (
            <>
              <div className="cx-chat-scroll" role="log" aria-label="Team messages">
                {messages.length === 0 && (
                  <div className="text-center text-slate-600 text-sm mt-8">No messages yet. Say hi! 👋</div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`cx-chat-row ${m.senderId===user._id?'own':''}`}>
                    <Avatar name={m.senderName} size="sm" color={m.senderId === user._id ? 'purple' : 'cyan'} />
                    <div className="cx-chat-message-body">
                      <div className="cx-chat-meta"><strong>{m.senderId===user._id?'You':m.senderName}</strong><small>{new Date(m.sentAt).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})}</small></div>
                      <div className="cx-chat-bubble">
                        {m.message}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="cx-chat-compose">
                <input
                  value={msg}
                  onChange={e => setMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Message your team..."
                  className="input-field" aria-label="Message your team" maxLength={4000}
                />
                <Button disabled={!chatReady} onClick={sendMessage}>Send</Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Tab: Members */}
      {tab === 'members' && (
        <div className="flex flex-col gap-3">
          {team.members?.map(m => (
            <Card key={m._id} className="cx-team-member">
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
              {isLeader&&m._id!==user._id&&<Button variant="ghost" onClick={()=>transfer(m._id)}>Make leader</Button>}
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
            <Card key={r._id} className="cx-team-member">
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
