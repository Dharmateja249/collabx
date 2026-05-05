import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services';
import { Card, Button, Input, Badge, SkillTag, Alert, Avatar } from '../../components/common';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({
    name:         user?.name        || '',
    bio:          user?.bio         || '',
    college:      user?.college     || '',
    github:       user?.github      || '',
    linkedin:     user?.linkedin    || '',
    availability: user?.availability || 'available',
    skillInput:   '',
    interestInput: '',
    skills:       user?.skills      || [],
    interests:    user?.interests   || [],
  });
  const [saving, setSaving]   = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError]     = useState('');

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const addSkill = () => {
    const s = form.skillInput.trim();
    if (s && !form.skills.includes(s)) {
      setForm(f => ({ ...f, skills: [...f.skills, s], skillInput: '' }));
    }
  };

  const removeSkill = (s) => setForm(f => ({ ...f, skills: f.skills.filter(x => x !== s) }));

  const addInterest = () => {
    const s = form.interestInput.trim();
    if (s && !form.interests.includes(s)) {
      setForm(f => ({ ...f, interests: [...f.interests, s], interestInput: '' }));
    }
  };

  const removeInterest = (s) => setForm(f => ({ ...f, interests: f.interests.filter(x => x !== s) }));

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await userService.updateProfile({
        name: form.name, bio: form.bio, college: form.college,
        github: form.github, linkedin: form.linkedin,
        availability: form.availability, skills: form.skills, interests: form.interests,
      });
      updateUser(res.data);
      setSuccess('Profile updated!');
      setEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Profile</h1>
        {!editing
          ? <Button variant="ghost" onClick={() => setEditing(true)}>Edit Profile</Button>
          : <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              <Button onClick={handleSave} loading={saving}>Save Changes</Button>
            </div>
        }
      </div>

      <Alert type="success" message={success} />
      <Alert type="error"   message={error} />

      {/* Identity card */}
      <Card className="mb-5">
        <div className="flex items-center gap-4 mb-4">
          <Avatar name={user?.name} size="lg" />
          <div>
            {editing ? (
              <Input name="name" value={form.name} onChange={handleChange} className="text-lg font-bold" />
            ) : (
              <h2 className="text-xl font-bold">{user?.name}</h2>
            )}
            <div className="text-sm text-slate-500 mt-0.5">{user?.email}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {editing ? (
            <>
              <Input label="Bio" name="bio" value={form.bio} onChange={handleChange} placeholder="Tell the world about yourself" className="col-span-2" />
              <Input label="College" name="college" value={form.college} onChange={handleChange} placeholder="BVRIT" />
              <div>
                <label className="text-sm text-slate-400 font-medium block mb-1">Availability</label>
                <select name="availability" value={form.availability} onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400">
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="open-to-offers">Open to Offers</option>
                </select>
              </div>
              <Input label="GitHub URL"   name="github"   value={form.github}   onChange={handleChange} placeholder="https://github.com/..." />
              <Input label="LinkedIn URL" name="linkedin" value={form.linkedin} onChange={handleChange} placeholder="https://linkedin.com/in/..." />
            </>
          ) : (
            <>
              {user?.bio      && <p className="col-span-2 text-sm text-slate-300">{user.bio}</p>}
              {user?.college  && <div><span className="text-xs text-slate-500">College</span><div className="text-sm">{user.college}</div></div>}
              <div>
                <span className="text-xs text-slate-500">Availability</span>
                <div className="mt-1"><Badge color={user?.availability === 'available' ? 'green' : 'muted'}>{user?.availability}</Badge></div>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Skills */}
      <Card className="mb-5">
        <h3 className="font-semibold mb-3">Skills</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {form.skills.map(s => (
            <div key={s} className="flex items-center gap-1">
              <SkillTag skill={s} />
              {editing && (
                <button onClick={() => removeSkill(s)} className="text-slate-600 hover:text-red-400 text-xs">✕</button>
              )}
            </div>
          ))}
          {form.skills.length === 0 && <span className="text-sm text-slate-600">No skills added yet.</span>}
        </div>
        {editing && (
          <div className="flex gap-2">
            <input
              value={form.skillInput}
              onChange={e => setForm(f => ({ ...f, skillInput: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              placeholder="Add a skill (e.g. React)"
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400"
            />
            <Button variant="ghost" onClick={addSkill}>Add</Button>
          </div>
        )}
      </Card>

      {/* Interests */}
      <Card>
        <h3 className="font-semibold mb-3">Interests</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {form.interests.map(i => (
            <div key={i} className="flex items-center gap-1">
              <Badge color="purple">{i}</Badge>
              {editing && (
                <button onClick={() => removeInterest(i)} className="text-slate-600 hover:text-red-400 text-xs">✕</button>
              )}
            </div>
          ))}
          {form.interests.length === 0 && <span className="text-sm text-slate-600">No interests added yet.</span>}
        </div>
        {editing && (
          <div className="flex gap-2">
            <input
              value={form.interestInput}
              onChange={e => setForm(f => ({ ...f, interestInput: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addInterest())}
              placeholder="Add an interest (e.g. AI/ML)"
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400"
            />
            <Button variant="ghost" onClick={addInterest}>Add</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
