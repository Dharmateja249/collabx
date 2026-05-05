import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { hackathonService, teamService } from '../../services';
import { Card, Button, Badge, Avatar, SkillTag, Spinner, Alert } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function HackathonDetail() {
  const { id }        = useParams();
  const { user }      = useAuth();
  const navigate      = useNavigate();
  const [hackathon, setHackathon] = useState(null);
  const [teams, setTeams]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [joining, setJoining]     = useState(false);

  useEffect(() => {
    Promise.all([hackathonService.getById(id), teamService.getAll(id)])
      .then(([hRes, tRes]) => { setHackathon(hRes.data); setTeams(tRes.data); })
      .catch(() => setError('Failed to load hackathon'))
      .finally(() => setLoading(false));
  }, [id]);

  const isParticipant = hackathon?.participants?.some(p => p._id === user?._id);

  const handleJoin = async () => {
    setJoining(true);
    try {
      await hackathonService.join(id);
      setHackathon(h => ({ ...h, participants: [...h.participants, user] }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><Spinner size="lg" /></div>;
  if (!hackathon) return <div className="p-8 text-slate-400">Hackathon not found.</div>;

  return (
    <div className="p-8 max-w-4xl">
      <button onClick={() => navigate('/hackathons')} className="text-slate-500 text-sm hover:text-cyan-400 mb-6 inline-block">← Back to Hackathons</button>

      <Alert type="error" message={error} />

      {/* Hero */}
      <Card className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold mb-2">{hackathon.title}</h1>
            <p className="text-slate-400 text-sm max-w-xl">{hackathon.description}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {hackathon.themes?.map(t => <Badge key={t}>{t}</Badge>)}
            </div>
          </div>
          {isParticipant
            ? <Badge color="green">✓ Registered</Badge>
            : <Button onClick={handleJoin} loading={joining}>Join Hackathon</Button>
          }
        </div>

        <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-700/50">
          {[
            { label: 'Start Date',   value: new Date(hackathon.startDate).toLocaleDateString() },
            { label: 'End Date',     value: new Date(hackathon.endDate).toLocaleDateString() },
            { label: 'Location',     value: hackathon.location },
            { label: 'Prize Pool',   value: hackathon.prizePool || 'TBD' },
          ].map(s => (
            <div key={s.label}>
              <div className="text-xs text-slate-500 mb-1">{s.label}</div>
              <div className="text-sm font-semibold">{s.value}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        {/* Teams */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold">Teams ({teams.length})</h2>
            {isParticipant && (
              <Button variant="ghost" onClick={() => navigate('/teams')} className="text-xs py-1 px-3">
                Browse all →
              </Button>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {teams.slice(0, 4).map(t => (
              <Card key={t._id} hover onClick={() => navigate(`/teams/${t._id}`)}>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-semibold text-sm">{t.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{t.members?.length} / {hackathon.teamSize?.max || 5} members</div>
                  </div>
                  <Badge color={t.isOpen ? 'green' : 'muted'}>{t.isOpen ? 'Open' : 'Full'}</Badge>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {t.requiredSkills?.slice(0, 3).map(s => <SkillTag key={s} skill={s} />)}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Participants */}
        <div>
          <h2 className="font-semibold mb-3">Participants ({hackathon.participants?.length})</h2>
          <Card>
            <div className="flex flex-col gap-3">
              {hackathon.participants?.slice(0, 8).map(p => (
                <div key={p._id} className="flex items-center gap-3">
                  <Avatar name={p.name} size="sm" />
                  <div>
                    <div className="text-sm font-medium">{p.name}</div>
                    <div className="flex gap-1 flex-wrap mt-0.5">
                      {p.skills?.slice(0, 2).map(s => <SkillTag key={s} skill={s} />)}
                    </div>
                  </div>
                </div>
              ))}
              {hackathon.participants?.length > 8 && (
                <div className="text-xs text-slate-500">+{hackathon.participants.length - 8} more</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
