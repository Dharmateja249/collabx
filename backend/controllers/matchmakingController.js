const mongoose=require('mongoose');
const User=require('../models/User');
const Team=require('../models/Team');
const Hackathon=require('../models/Hackathon');
const {rank}=require('../services/matchmaking');
const profileFields='name college bio skills interests availability github linkedin portfolio achievements';
async function matchmaking(req,res,next){
 try{
  const {hackathonId,teamId,skills}=req.query;
  if(typeof hackathonId!=='string'||!mongoose.isValidObjectId(hackathonId)||teamId!==undefined&&(typeof teamId!=='string'||!mongoose.isValidObjectId(teamId)))return res.status(400).json({message:'Select a valid hackathon and team'});
  if(skills!==undefined&&(typeof skills!=='string'||skills.length>2000||skills.split(',').length>30||skills.split(',').some(s=>s.length>80)))return res.status(400).json({message:'Enter up to 30 skills, each at most 80 characters'});
  const h=await Hackathon.findById(hackathonId).select('title participants teamSize themes isActive endDate').lean();
  if(!h)return res.status(404).json({message:'Hackathon not found'});
  const current=await Team.findOne({hackathonId,members:req.user._id,archivedAt:null}).select('name leader members requiredSkills isOpen invitations').lean();
  if(teamId&&(!current||String(current._id)!==teamId))return res.status(403).json({message:'Select a team you belong to'});
  const team=current;
  const members=team?.members||[req.user._id];
  const memberProfiles=await User.find({_id:{$in:members}}).select('skills interests').lean();
  const occupied=await Team.find({hackathonId,archivedAt:null}).distinct('members');
  const exclude=new Set([...occupied,...members].map(String));
  const participants=h.participants.filter(id=>!exclude.has(String(id)));
  const candidates=await User.find({_id:{$in:participants},availability:{$ne:'busy'}}).select(profileFields).sort({_id:1}).limit(501).lean();
  const requirements=skills===undefined?(team?.requiredSkills||[]):skills.split(',');
  const slots=Math.max(0,(h.teamSize?.max||5)-members.length);
  const pending=(team?.invitations||[]).filter(i=>i.status==='pending').map(i=>String(i.user));
  const pendingSet=new Set(pending);
  const available=candidates.slice(0,500).filter(u=>!pendingSet.has(String(u._id)));
  const result=rank({requirements,covered:memberProfiles.flatMap(p=>p.skills||[]),interests:[...(req.user.interests||[]),...(h.themes||[])],candidates:available,slots:Math.max(0,slots-pending.length)});
  const joined=h.participants.some(id=>String(id)===String(req.user._id));
  const active=h.isActive&&new Date(h.endDate)>=new Date();
  res.json({...result,ranked:result.ranked.slice(0,100),suggested:result.suggested.filter(id=>result.ranked.slice(0,100).some(u=>String(u._id)===String(id))),slots,pendingCount:pending.length,joined,active,team:team?{_id:team._id,name:team.name}:null,canInvite:Boolean(active&&joined&&team?.isOpen&&String(team.leader)===String(req.user._id)&&slots>pending.length),candidateLimitReached:candidates.length>500});
 }catch(e){next(e)}
}
module.exports={matchmaking};
