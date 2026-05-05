const User = require('../models/User');

// GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.skill) filter.skills = { $in: [new RegExp(req.query.skill, 'i')] };
    const users = await User.find(filter).select('-password');
    res.json(users);
  } catch (error) { next(error); }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password')
      .populate('hackathonsParticipated', 'title startDate endDate')
      .populate('teams', 'name');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) { next(error); }
};

// PUT /api/users/profile
const updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name','bio','skills','interests','availability','college','github','linkedin','portfolio','achievements'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    // Strip fake _id from achievements so MongoDB generates valid ObjectIds
    if (updates.achievements) {
      updates.achievements = updates.achievements.map(({ _id, ...rest }) => rest);
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json(user);
  } catch (error) { next(error); }
};

// GET /api/users/recommend
const recommendTeammates = async (req, res, next) => {
  try {
    const me = await User.findById(req.user._id);
    if (!me) return res.status(404).json({ message: 'User not found' });

    const others = await User.find({ _id: { $ne: me._id } }).select('-password');

    const mySkills    = me.skills.map(s => s.toLowerCase());
    const myInterests = me.interests.map(i => i.toLowerCase());

    const scored = others.map(u => {
      const theirSkills    = u.skills.map(s => s.toLowerCase());
      const theirInterests = u.interests.map(i => i.toLowerCase());
      const sharedSkills    = mySkills.filter(s => theirSkills.includes(s));
      const sharedInterests = myInterests.filter(i => theirInterests.includes(i));

      let score = 0;
      if (mySkills.length > 0)    score += (sharedSkills.length / mySkills.length) * 60;
      if (myInterests.length > 0) score += (sharedInterests.length / myInterests.length) * 40;
      if (u.availability === 'available') score = Math.min(100, score + 10);

      // Bonus for achievements
      if (u.achievements?.length > 0) score = Math.min(100, score + u.achievements.length * 2);

      return {
        _id: u._id, name: u.name, email: u.email, skills: u.skills,
        interests: u.interests, availability: u.availability, college: u.college,
        bio: u.bio, github: u.github, linkedin: u.linkedin,
        achievements: u.achievements || [],
        sharedSkills, sharedInterests,
        compatibilityScore: Math.round(score),
      };
    });

    scored.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    res.json(scored.slice(0, 20));
  } catch (error) { next(error); }
};

module.exports = { getAllUsers, getUserById, updateProfile, recommendTeammates };
