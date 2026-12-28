const Team      = require('../models/Team');
const getIO     = () => require('../server').io;
const Hackathon = require('../models/Hackathon');
const User      = require('../models/User');
const reservedSeats = (max, except) => ({
  $lt: [
    { $add: [
      { $size: '$members' },
      { $size: { $filter: {
        input: { $ifNull: ['$invitations', []] },
        as: 'reservation',
        cond: { $and: [
          { $eq: [String.fromCharCode(36, 36) + 'reservation.status', 'pending'] },
          ...(except ? [{ $ne: [String.fromCharCode(36, 36) + 'reservation.user', except] }] : [])
        ] }
      } } }
    ] },
    max
  ]
});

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

    await team.populate('members', 'name skills');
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
    const filter = {archivedAt:null,...(req.query.hackathonId ? {hackathonId:req.query.hackathonId}: {})};
    const teams  = await Team.find(filter).select('-chatMessages -joinRequests -invitations')
      .populate('leader',      'name')
      .populate('members',     'name skills availability')
      .populate('hackathonId', 'title startDate endDate teamSize');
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
      .populate('leader',      'name skills')
      .populate('members',     'name skills availability bio')
      .populate('hackathonId', 'title startDate endDate teamSize')
      .populate('joinRequests.user', 'name skills');

    if (!team) return res.status(404).json({ message: 'Team not found' });
    const result = team.toObject();
    delete result.chatMessages;
    delete result.invitations;
    if (String(team.leader?._id) !== String(req.user._id)||!team.members.some(m=>String(m._id)===String(req.user._id))) result.joinRequests = result.joinRequests.filter(r => String(r.user?._id) === String(req.user._id));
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

    if(req.body.message!==undefined&&(typeof req.body.message!=='string'||req.body.message.length>1000))return res.status(400).json({message:'Invalid request message'});
    const saved=await Team.updateOne({_id:team._id,isOpen:true,joinRequests:{$not:{$elemMatch:{user:req.user._id,status:'pending'}}}},{$push:{joinRequests:{user:req.user._id,message:req.body.message||''}}});
    if(!saved.modifiedCount)return res.status(409).json({message:'Request already pending or team closed'});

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
    if (team.leader.toString() !== req.user._id.toString() || !team.members.includes(req.user._id)) {
      return res.status(403).json({ message: 'Only the team leader can manage join requests' });
    }

    const request = team.joinRequests.id(req.params.requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });

    if (request.status !== 'pending') return res.status(409).json({message:'Request already resolved'});
    const filter={_id:team._id,leader:req.user._id,joinRequests:{$elemMatch:{_id:request._id,status:'pending'}}};
    const update={$set:{'joinRequests.$.status':action==='accept'?'accepted':'rejected'}};
    if (action === 'accept') {
      // Check hackathon team size limit
      const hackathon = await Hackathon.findById(team.hackathonId);
      if (!hackathon || !hackathon.participants.includes(request.user)) return res.status(409).json({message:'Requester must join the hackathon'});
      if (await Team.exists({hackathonId:team.hackathonId,members:request.user})) return res.status(409).json({message:'Requester already belongs to a team'});
      if (!team.isOpen) return res.status(409).json({message:'Team is closed'});
      if (team.members.length >= hackathon.teamSize.max) {
        return res.status(400).json({ message: 'Team has reached the maximum member limit' });
      }

      filter.isOpen=true;
      filter.$expr=reservedSeats(hackathon.teamSize.max,request.user);
      update.$set['invitations.$[reservation].status']='accepted';
      update.$addToSet={members:request.user};
    }
    const result=await Team.updateOne(filter,update,action==='accept'?{arrayFilters:[{'reservation.user':request.user,'reservation.status':'pending'}]}:{});
    if(!result.modifiedCount)return res.status(409).json({message:'Request resolved or all seats occupied or reserved'});
    if(action==='accept')await User.findByIdAndUpdate(request.user,{$addToSet:{teams:team._id}});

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
      .populate('chatMessages.sender', 'name');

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
    if (team.leader.toString() !== req.user._id.toString() || !team.members.includes(req.user._id)) {
      return res.status(403).json({ message: 'Only the team leader can send invites' });
    }

    if (!team.isOpen) {
      return res.status(400).json({ message: 'This team is not accepting members' });
    }

    if (team.members.some(m => m.toString() === userId)) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    if(!await User.exists({_id:userId}))return res.status(404).json({message:'User not found'});
    const hackathon=await Hackathon.findById(team.hackathonId);
    if(!hackathon || !hackathon.participants.some(id=>String(id)===String(userId)))return res.status(409).json({message:'Invitee must join the hackathon first'});
    if(await Team.exists({hackathonId:team.hackathonId,members:userId}))return res.status(409).json({message:'Invitee already belongs to a team'});
    if(team.members.length>=hackathon.teamSize.max)return res.status(409).json({message:'Team is full'});
    const updated=await Team.updateOne({_id:team._id,leader:req.user._id,isOpen:true,archivedAt:null,members:{$ne:userId},$expr:reservedSeats(hackathon.teamSize.max),invitations:{$not:{$elemMatch:{user:userId,status:'pending'}}}},{$push:{invitations:{user:userId}}});
    if(!updated.modifiedCount)return res.status(409).json({message:'Invitation already pending, team closed, or all seats reserved'});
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

const getInvitations=async(req,res,next)=>{
 try{
  const teams=await Team.find({archivedAt:null,invitations:{$elemMatch:{user:req.user._id,status:'pending'}}}).select('name leader hackathonId invitations').populate('leader','name').populate('hackathonId','title');
  res.json(teams.flatMap(t=>t.invitations.filter(i=>String(i.user)===String(req.user._id)&&i.status==='pending').map(i=>({id:i.id,teamId:t.id,teamName:t.name,leader:t.leader?.name,hackathon:t.hackathonId?.title,createdAt:i.createdAt}))));
 }catch(e){next(e)}
};
const respondInvitation=async(req,res,next)=>{
 try{
  const {action}=req.body;
  if(!['accept','reject'].includes(action))return res.status(400).json({message:'Invalid action'});
  const team=await Team.findById(req.params.id);
  if(!team)return res.status(404).json({message:'Team not found'});
  const invite=team.invitations.id(req.params.invitationId);
  if(!invite||String(invite.user)!==String(req.user._id))return res.status(404).json({message:'Invitation not found'});
  if(invite.status!=='pending')return res.status(409).json({message:'Invitation already resolved'});
  const filter={_id:team._id,invitations:{$elemMatch:{_id:invite._id,user:req.user._id,status:'pending'}}};
  const update={$set:{'invitations.$.status':action==='accept'?'accepted':'rejected'}};
  if(action==='accept'){
   const h=await Hackathon.findOne({_id:team.hackathonId,participants:req.user._id});
   if(!h||!team.isOpen||await Team.exists({hackathonId:team.hackathonId,members:req.user._id}))return res.status(409).json({message:'You are no longer eligible to join'});
   filter.isOpen=true;filter.$expr=reservedSeats(h.teamSize.max,req.user._id);
   update.$addToSet={members:req.user._id};
  }
  const result=await Team.updateOne(filter,update);
  if(!result.modifiedCount)return res.status(409).json({message:'Invitation changed or team is full'});
  if(action==='accept')await User.findByIdAndUpdate(req.user._id,{$addToSet:{teams:team._id}});
  res.json({message:action==='accept'?'Invitation accepted':'Invitation rejected'});
 }catch(e){next(e)}
};
const leaveTeam=async(req,res,next)=>{
 try{
  const t=await Team.findOne({_id:req.params.id,members:req.user._id});
  if(!t)return res.status(404).json({message:'Team membership not found'});
  const leader=String(t.leader)===String(req.user._id);
  if(leader&&t.members.length>1)return res.status(409).json({message:'Transfer leadership before leaving'});
  const filter={_id:t._id,members:req.user._id,leader:t.leader};
  const update={$pull:{members:req.user._id}};
  if(leader){filter.$expr={$eq:[{$size:'$members'},1]};update.$set={isOpen:false,archivedAt:new Date()};}
  const result=await Team.updateOne(filter,update);
  if(!result.modifiedCount)return res.status(409).json({message:'Team membership changed'});
  await User.updateOne({_id:req.user._id},{$pull:{teams:t._id}});
  if(leader)await Hackathon.updateOne({_id:t.hackathonId},{$pull:{teams:t._id}});
  await require('mongoose').model('Task').updateMany({team:t._id,assignee:req.user._id},{$set:{assignee:null}});
  getIO().in('user_'+req.user.id).socketsLeave(t.id);
  res.json({message:leader?'Team archived':'Team left'});
 }catch(e){next(e)}
};
const transferLeadership=async(req,res,next)=>{
 try{
  const {userId}=req.body;
  if(typeof userId!=='string'||userId===String(req.user._id)||!require('mongoose').isValidObjectId(userId))return res.status(400).json({message:'Choose another team member'});
  const result=await Team.updateOne({_id:req.params.id,leader:req.user._id,members:{$all:[req.user._id,userId]},archivedAt:null},{$set:{leader:userId}});
  if(!result.modifiedCount)return res.status(403).json({message:'Only the current leader can transfer to a member'});
  res.json({message:'Leadership transferred'});
 }catch(e){next(e)}
};
module.exports = { leaveTeam, transferLeadership, getInvitations, respondInvitation, createTeam, getTeams, getTeamById, requestToJoin, handleJoinRequest, getChatHistory, inviteToTeam };
