const mongoose = require('mongoose');
const express = require('express');
const { protect } = require('../middleware/auth');
const Team = require('../models/Team');
const router = express.Router();
const schema = new mongoose.Schema({
 title: {type:String, required:true, trim:true, maxlength:120},
 description: {type:String, required:true, trim:true, maxlength:3000},
 techStack: [String], tags: [String],
 githubUrl: String, demoUrl: String,
 team: {type:mongoose.Schema.Types.ObjectId, ref:'Team'},
 hackathon: {type:mongoose.Schema.Types.ObjectId, ref:'Hackathon'},
 createdBy: {type:mongoose.Schema.Types.ObjectId, ref:'User', required:true},
 likes: [{type:mongoose.Schema.Types.ObjectId, ref:'User'}],
 views: {type:Number, default:0}
}, {timestamps:true});
const Project = mongoose.model('Project', schema);
const wrap = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const populate = q => q.populate('createdBy','name').populate('team','name').populate('hackathon','title');
router.use(protect);
router.get('/',wrap(async(req,res)=>{
 const {author}=req.query;
 if(author!==undefined&&(typeof author!=='string'||!mongoose.isValidObjectId(author)))return res.status(400).json({message:'Invalid author'});
 res.json(await populate(Project.find(author?{createdBy:author}:{}).sort({createdAt:-1}).limit(200)));
}));
router.get('/:id',wrap(async(req,res)=>{
 const project=await populate(Project.findByIdAndUpdate(req.params.id,{$inc:{views:1}},{new:true}));
 if(!project)return res.status(404).json({message:'Project not found'});
 res.json(project);
}));
router.post('/',wrap(async(req,res)=>{
 const {title,description,techStack=[],tags=[],githubUrl='',demoUrl='',teamId}=req.body;
 if(typeof title!=='string'||typeof description!=='string'||!title.trim()||!description.trim())return res.status(400).json({message:'Title and description required'});
 const validList=v=>Array.isArray(v)&&v.length<=30&&v.every(s=>typeof s==='string'&&s.length<=80);
 const validUrl=v=>typeof v==='string'&&v.length<=2048&&(!v||/^https?:\/\//i.test(v));
 if(!validList(techStack)||!validList(tags)||!validUrl(githubUrl)||!validUrl(demoUrl))return res.status(400).json({message:'Invalid tags or links'});
 let team;
 if(teamId){
 team=await Team.findOne({_id:teamId,members:req.user._id,archivedAt:null});
 if(!team)return res.status(403).json({message:'Team membership required'});
 }
 const project=await Project.create({title,description,techStack,tags,githubUrl,demoUrl,team:team?._id,hackathon:team?.hackathonId,createdBy:req.user._id});
 res.status(201).json(await populate(Project.findById(project._id)));
}));
router.put('/:id/like',wrap(async(req,res)=>{
 const id=req.user._id;
 const project=await Project.findByIdAndUpdate(req.params.id,[{$set:{likes:{$cond:[{$in:[id,'$likes']},{$setDifference:['$likes',[id]]},{$concatArrays:['$likes',[id]]}]}}}],{new:true,updatePipeline:true});
 if(!project)return res.status(404).json({message:'Project not found'});
 res.json(await populate(Project.findById(project._id)));
}));
router.delete('/:id',wrap(async(req,res)=>{
 const project=await Project.findOneAndDelete({_id:req.params.id,createdBy:req.user._id});
 if(!project)return res.status(404).json({message:'Project not found'});
 res.json({message:'Project deleted'});
}));
module.exports=router;
