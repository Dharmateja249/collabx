const express = require('express');
const mongoose = require('mongoose');
const {createHash}=require('node:crypto');
const { protect } = require('../middleware/auth');
const Team = require('../models/Team');
const router = express.Router();
const taskSchema=new mongoose.Schema({
 team: {type:mongoose.Schema.Types.ObjectId, required:true, index:true},
 title: {type:String, required:true, trim:true, maxlength:200},
 description: {type:String, maxlength:3000, default:''},
 status: {type:String, enum:['todo','inprogress','review','done'], default:'todo'},
 priority: {type:String, enum:['low','medium','high'], default:'medium'},
 assignee: {type:mongoose.Schema.Types.ObjectId, ref:'User', default:null},
 dueDate: {type:Date, default:null},
 legacyKey: {type:String,select:false}
}, {timestamps:true});
taskSchema.index({team:1,legacyKey:1},{unique:true,partialFilterExpression:{legacyKey:{$exists:true}}});
const Task=mongoose.model('Task',taskSchema);
const wrap = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
router.use('/:teamId',protect,wrap(async(req,res,next)=>{
 if(!mongoose.isValidObjectId(req.params.teamId))return res.status(400).json({message:'Invalid team'});
 const team=await Team.findOne({_id:req.params.teamId,members:req.user._id}).select('members');
 if(!team)return res.status(403).json({message:'Team membership required'});
 req.taskTeam=team; next();
}));
const fields = (req) => {
 const out={};
 for(const key of ['title','description','status','priority','assignee','dueDate']) if(Object.hasOwn(req.body,key))out[key]=req.body[key];
 if(out.assignee==='')out.assignee=null;
 if(out.dueDate==='')out.dueDate=null;
 if(out.assignee && !req.taskTeam.members.some(id=>String(id)===String(out.assignee)))throw Object.assign(new Error('Assignee must be a team member'),{status:400});
 return out;
};
const serialize = task => ({...task.toObject(),id:String(task._id)});
router.get('/:teamId',wrap(async(req,res)=>{
 const tasks=await Task.find({team:req.taskTeam._id}).sort({createdAt:1});
 res.json(tasks.map(serialize));
}));
router.post('/:teamId',wrap(async(req,res)=>{
 const task=await Task.create({...fields(req),team:req.taskTeam._id});
 res.status(201).json(serialize(task));
}));
router.post('/:teamId/import',wrap(async(req,res)=>{
 const list=req.body.tasks;
 if(!Array.isArray(list)||list.length>50)return res.status(400).json({message:'Import up to 50 tasks at a time'});
 let imported=0,skipped=0;
 for(const raw of list){
  if(!raw||typeof raw.legacyId!=='string'||raw.legacyId.length>200){skipped++;continue;}
  const body={...raw};
  if(body.assignee&&!req.taskTeam.members.some(id=>String(id)===String(body.assignee)))body.assignee=null;
  const legacyKey=createHash('sha256').update(raw.legacyId).digest('hex');
  let doc;
  try{doc=new Task({...fields({body,taskTeam:req.taskTeam}),team:req.taskTeam._id,legacyKey});await doc.validate();}
  catch(e){if(e.name==='ValidationError'||e.status===400){skipped++;continue;}throw e;}
  const value=doc.toObject();delete value._id;
  const original=new Date(raw.createdAt);value.createdAt=Number.isFinite(original.getTime())?original:new Date();value.updatedAt=new Date();
  try{
   const result=await Task.updateOne({team:req.taskTeam._id,legacyKey},{$setOnInsert:value},{upsert:true,timestamps:false});
   imported+=result.upsertedCount;
  }catch(e){if(e.code!==11000)throw e;}
 }
 res.json({imported,skipped});
}));
router.patch('/:teamId/:id',wrap(async(req,res)=>{
 const task=await Task.findOneAndUpdate({_id:req.params.id,team:req.taskTeam._id},{$set:fields(req)},{new:true,runValidators:true});
 if(!task)return res.status(404).json({message:'Task not found'});
 res.json(serialize(task));
}));
router.delete('/:teamId/:id',wrap(async(req,res)=>{
 const task=await Task.findOneAndDelete({_id:req.params.id,team:req.taskTeam._id});
 if(!task)return res.status(404).json({message:'Task not found'});
 res.json({message:'Task deleted'});
}));
module.exports=router;
