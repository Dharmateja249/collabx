const Hackathon = require('../models/Hackathon');
const User      = require('../models/User');
const Team = require('../models/Team');

// @desc  Create a hackathon
// @route POST /api/hackathons
// @access Private
const createHackathon = async (req, res, next) => {
  try {
    const { title, description, themes, teamSize, startDate, endDate, location, prizePool } = req.body;

    if (!title || !description || !startDate || !endDate) {
      return res.status(400).json({ message: 'Title, description, start and end dates are required' });
    }

    const start = new Date(startDate), end = new Date(endDate);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) return res.status(400).json({message:'Invalid hackathon dates'});
    if (teamSize && (!Number.isInteger(teamSize.min) || !Number.isInteger(teamSize.max) || teamSize.min < 1 || teamSize.max < teamSize.min || teamSize.max > 100)) return res.status(400).json({message:'Invalid team size'});
    const hackathon = await Hackathon.create({
      title,
      description,
      themes:    themes    || [],
      teamSize:  teamSize  || { min: 1, max: 5 },
      startDate,
      endDate,
      location:  location  || 'Online',
      prizePool: prizePool || '',
      createdBy: req.user._id,
      participants: [req.user._id], // Creator auto-joins
    });

    // Add to creator's participated list
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { hackathonsParticipated: hackathon._id },
    });

    res.status(201).json(hackathon);
  } catch (error) {
    next(error);
  }
};

// @desc  Get all hackathons
// @route GET /api/hackathons
// @access Private
const getHackathons = async (req, res, next) => {
  try {
    const hackathons = await Hackathon.find({ isActive: true })
      .populate('createdBy', 'name email')
      .sort({ startDate: 1 }); // Upcoming first
    res.json(hackathons);
  } catch (error) {
    next(error);
  }
};

// @desc  Get single hackathon
// @route GET /api/hackathons/:id
// @access Private
const getHackathonById = async (req, res, next) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('participants', 'name email skills')
      .populate('teams', 'name members requiredSkills isOpen');

    if (!hackathon) return res.status(404).json({ message: 'Hackathon not found' });
    res.json(hackathon);
  } catch (error) {
    next(error);
  }
};

// @desc  Join a hackathon
// @route POST /api/hackathons/:id/join
// @access Private
const joinHackathon = async (req, res, next) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: 'Hackathon not found' });

    const alreadyJoined = hackathon.participants.includes(req.user._id);
    if (alreadyJoined) {
      return res.status(400).json({ message: 'You have already joined this hackathon' });
    }

    hackathon.participants.addToSet(req.user._id);
    await hackathon.save();

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { hackathonsParticipated: hackathon._id },
    });

    res.json({ message: 'Successfully joined the hackathon', hackathon });
  } catch (error) {
    next(error);
  }
};

// @desc  Leave a hackathon
// @route POST /api/hackathons/:id/leave
// @access Private
const leaveHackathon = async (req, res, next) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: 'Hackathon not found' });

    if (await Team.exists({hackathonId:hackathon._id,members:req.user._id})) return res.status(409).json({message:'Leave your team before leaving the hackathon'});
    hackathon.participants = hackathon.participants.filter(
      (p) => p.toString() !== req.user._id.toString()
    );
    await hackathon.save();

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { hackathonsParticipated: hackathon._id },
    });

    res.json({ message: 'Left the hackathon' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createHackathon, getHackathons, getHackathonById, joinHackathon, leaveHackathon };
