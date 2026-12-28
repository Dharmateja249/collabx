const Team      = require('../models/Team');
const getIO     = () => require('../server').io;
const Hackathon = require('../models/Hackathon');
const User      = require('../models/User');

// @desc  Create a team for a hackathon
// @route POST /api/teams
// @access Private
const createTeam = async (req, res, next) => {
  try {
    const { name, hackathonId, requiredSkills, description } = req.body;

    if (!name || !hackathonId) {
      return res.status(400).json({ message: 'Team name and hackathon are required' });
    }

    // Must be a participant in the hackathon
    const hackathon = await Hackathon.findById(hackathonId);
    if (!hackathon) return res.status(404).json({ message: 'Hackathon not found' });

    const isParticipant = hackathon.participants.includes(req.user._id);
    if (!isParticipant) {
      return res.status(403).json({ message: 'You must join the hackathon before creating a team' });
    }

    // Check if user already has a team in this hackathon
    const existingTeam = await Team.findOne({
      hackathonId,
      members: req.user._id,
    });
    if (existingTeam) {
      return res.status(400).json({ message: 'You already belong to a team in this hackathon' });
    }

    const team = await Team.create({
      name,
      hackathonId,
      leader:        req.user._id,
      members:       [req.user._id],
      requiredSkills: requiredSkills || [],
      description:   description || '',
    });

    // Register team in hackathon and user
    await Hackathon.findByIdAndUpdate(hackathonId, { $addToSet: { teams: team._id } });
    await User.findByIdAndUpdate(req.user._id,     { $addToSet: { teams: team._id } });

    await team.populate('members', 'name email skills');
    res.status(201).json(team);
  } catch (error) {
    next(error);
  }
};

// @desc  Get all teams (optionally filter by hackathon)
// @route GET /api/teams?hackathonId=xxx
// @access Private
const getTeams = async (req, res, next) => {
  try {
    const filter = req.query.hackathonId ? { hackathonId: req.query.hackathonId } : {};
    const teams  = await Team.find(filter).select('-chatMessages -joinRequests')
      .populate('leader',      'name email')
      .populate('members',     'name email skills availability')
      .populate('hackathonId', 'title startDate endDate');
    res.json(teams);
  } catch (error) {
    next(error);
  }
};

// @desc  Get single team
// @route GET /api/teams/:id
// @access Private
const getTeamById = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('leader',      'name email skills')
      .populate('members',     'name email skills availability bio')
      .populate('hackathonId', 'title startDate endDate')
      .populate('joinRequests.user', 'name email skills');

    if (!team) return res.status(404).json({ message: 'Team not found' });
    const result = team.toObject();
    delete result.chatMessages;
    if (String(team.leader._id) !== String(req.user._id)) result.joinRequests = result.joinRequests.filter(r => String(r.user?._id) === String(req.user._id));
    res.json(result);
  } catch (error) {
    next(error);
  }
};

// @desc  Request to join a team
// @route POST /api/teams/:id/request
// @access Private
const requestToJoin = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    if (!team.isOpen) {
      return res.status(400).json({ message: 'This team is not accepting new members' });
    }

    if (!await Hackathon.exists({_id:team.hackathonId,participants:req.user._id})) return res.status(403).json({message:'Join the hackathon first'});
    if (await Team.exists({hackathonId:team.hackathonId,members:req.user._id})) return res.status(409).json({message:'Already on a team in this hackathon'});
    // Already a member?
    if (team.members.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are already a member of this team' });
    }

    // Already requested?
    const alreadyRequested = team.joinRequests.find(
      (r) => r.user.toString() === req.user._id.toString() && r.status === 'pending'
    );
    if (alreadyRequested) {
      return res.status(400).json({ message: 'You have already sent a join request' });
    }

    team.joinRequests.push({
      user:    req.user._id,
      message: req.body.message || '',
    });
    await team.save();

    // Emit socket notification to team leader
    try {
      const io = getIO();
      const requester = await User.findById(req.user._id).select('name');
      const populatedTeam = await Team.findById(team._id).populate('leader', 'name');
      io.to(`user_${populatedTeam.leader._id}`).emit('join_request', {
        leaderId:      populatedTeam.leader._id.toString(),
        requesterName: requester.name,
        teamName:      team.name,
        teamId:        team._id.toString(),
        message:       req.body.message || '',
      });
    } catch(e) {}

    res.json({ message: 'Join request sent successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc  Accept or reject a join request (leader only)
// @route PUT /api/teams/:id/requests/:requestId
// @access Private
const handleJoinRequest = async (req, res, next) => {
  try {
    const { action } = req.body; // 'accept' or 'reject'
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be accept or reject' });
    }

    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    // Only the team leader can respond
    if (team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the team leader can manage join requests' });
    }

    const request = team.joinRequests.id(req.params.requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });

    if (request.status !== 'pending') return res.status(409).json({message:'Request already resolved'});
    if (action === 'accept') {
      // Check hackathon team size limit
      const hackathon = await Hackathon.findById(team.hackathonId);
      if (!hackathon || !hackathon.participants.includes(request.user)) return res.status(409).json({message:'Requester must join the hackathon'});
      if (await Team.exists({hackathonId:team.hackathonId,members:request.user})) return res.status(409).json({message:'Requester already belongs to a team'});
      if (!team.isOpen) return res.status(409).json({message:'Team is closed'});
      if (team.members.length >= hackathon.teamSize.max) {
        return res.status(400).json({ message: 'Team has reached the maximum member limit' });
      }

      request.status = 'accepted';
      team.members.addToSet(request.user);

      // Update user's teams list
      await User.findByIdAndUpdate(request.user, { $addToSet: { teams: team._id } });
    } else {
      request.status = 'rejected';
    }

    await team.save();

    // Emit socket notification to requester
    try {
      const io = getIO();
      const eventName = action === 'accept' ? 'request_approved' : 'request_rejected';
      io.to(`user_${request.user}`).emit(eventName, {
        userId:   request.user.toString(),
        teamName: team.name,
        teamId:   team._id.toString(),
      });
    } catch(e) {}

    res.json({ message: `Request ${action}ed successfully` });
  } catch (error) {
    next(error);
  }
};

// @desc  Get chat history for a team
// @route GET /api/teams/:id/chat
// @access Private (members only)
const getChatHistory = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('chatMessages.sender', 'name email');

    if (!team) return res.status(404).json({ message: 'Team not found' });

    // Only members can read chat
    const isMember = team.members.some((m) => m.toString() === req.user._id.toString());
    if (!isMember) return res.status(403).json({ message: 'Only team members can view chat' });

    res.json(team.chatMessages);
  } catch (error) {
    next(error);
  }
};


// @desc  Invite a user to your team
// @route POST /api/teams/:id/invite
// @access Private (leader only)
const inviteToTeam = async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId is required' });

    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    // Only leader can invite
    if (team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the team leader can send invites' });
    }

    if (!team.isOpen) {
      return res.status(400).json({ message: 'This team is not accepting members' });
    }

    if (team.members.some(m => m.toString() === userId)) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    // Emit socket invite notification to the user
    try {
      const io = getIO();
      const inviter = await User.findById(req.user._id).select('name');
      io.to(`user_${userId}`).emit('team_invite', {
        userId,
        teamId:      team._id.toString(),
        teamName:    team.name,
        inviterName: inviter.name,
      });
    } catch(e) {}

    res.json({ message: 'Invite sent successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTeam, getTeams, getTeamById, requestToJoin, handleJoinRequest, getChatHistory, inviteToTeam };
