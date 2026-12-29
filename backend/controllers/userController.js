const User = require('../models/User');

// GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if(req.query.skill!==undefined){
      if(typeof req.query.skill!=='string'||req.query.skill.length>80)return res.status(400).json({message:'Invalid skill filter'});
      const literal=Array.from(req.query.skill,c=>'.*+?^$(){}[]|'.includes(c)||c===String.fromCharCode(92)?String.fromCharCode(92)+c:c).join('');
      filter.skills={$in:[new RegExp(literal,'i')]};
    }
    if(['available','busy','open-to-offers'].includes(req.query.availability))filter.availability=req.query.availability;
    const users = await User.find(filter).select('-password -email').limit(200);
    res.json(users);
  } catch (error) { next(error); }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password -email')
      .populate('hackathonsParticipated', 'title startDate endDate themes location isActive')
      .populate({path:'teams',select:'name archivedAt hackathonId',populate:{path:'hackathonId',select:'title'}});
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

    const validLink=value=>{if(value==='')return true;if(typeof value!=='string'||value.length>2048)return false;try{return ['https:','http:'].includes(new URL(value).protocol)}catch{return false}};
    for(const field of ['github','linkedin','portfolio'])if(updates[field]!==undefined&&!validLink(updates[field]))return res.status(400).json({message:'Profile links must use HTTP or HTTPS'});
    for(const field of ['skills','interests'])if(updates[field]!==undefined&&(!Array.isArray(updates[field])||updates[field].length>50||updates[field].some(v=>typeof v!=='string'||v.length>80)))return res.status(400).json({message:'Invalid '+field});
    if(updates.achievements!==undefined&&(!Array.isArray(updates.achievements)||updates.achievements.length>50||updates.achievements.some(a=>!a||typeof a!=='object'||(a.link!==undefined&&!validLink(a.link)))))return res.status(400).json({message:'Invalid achievements'});
    // Strip fake _id from achievements so MongoDB generates valid ObjectIds
    if (updates.achievements) {
      updates.achievements = updates.achievements.map(({ _id, ...rest }) => rest);
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('-password');
    res.json(user);
  } catch (error) { next(error); }
};

// GET /api/users/recommend
const recommendTeammates = async (req, res, next) => {
  try {
    const me = await User.findById(req.user._id);
    if (!me) return res.status(404).json({ message: 'User not found' });

    const others = await User.find({ _id: { $ne: me._id } }).select('-password -email').limit(500);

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
        _id: u._id, name: u.name, skills: u.skills,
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
