const {randomBytes,randomUUID}=require('node:crypto');
const jwt=require('jsonwebtoken');
const mongoose=require('mongoose');
const User=require('../models/User'),Hackathon=require('../models/Hackathon'),Team=require('../models/Team'),Session=require('../models/Session');
const {run}=require('../services/demoScope');
let provisioning=0;
const cap=25;
async function demo(req,res,next){
 if(provisioning>=2)return res.status(429).json({message:'Demo setup is busy. Try again shortly.'});
 provisioning++;
 try{
  const active=await Session.collection.countDocuments({demoScope:{$type:'string'},expiresAt:{$gt:new Date()}});
  if(active+provisioning>cap)return res.status(429).json({message:'All demo spaces are busy. Try again later or create a free account.'});
  const id=randomBytes(16).toString('hex'),exp=Math.floor(Date.now()/1000)+3600,expiresAt=new Date(exp*1000);
  const result=await run({id,expiresAt},async()=>{
   const names=[
    ['Demo Builder',['React','JavaScript'],['Education']],
    ['Demo Rohan',['Node.js','MongoDB','REST APIs'],['Education']],
    ['Demo Meera',['Python','Machine Learning'],['AI','Education']],
    ['Demo Kavya',['Figma','UI/UX','CSS'],['Design','Education']],
    ['Demo Nisha',['Docker','AWS'],['Sustainability']],
   ];
   const bios=['Frontend builder exploring educational products and accessible interfaces.','Backend engineer interested in reliable APIs, database modeling and team collaboration.','AI developer focused on practical machine learning for education and responsible experimentation.','Product designer turning user interviews into accessible prototypes and design systems.','DevOps builder interested in reproducible deployments and sustainable cloud infrastructure.'];
   const people=[];
   for(const [name,skills,interests] of names){
    people.push(await User.create({name,email:'demo-'+id+'-'+people.length+'@demo.invalid',password:randomBytes(32).toString('hex'),skills,interests,bio:bios[people.length]+' Fictional demo persona.',college:'Demo Campus (fictional)'}));
   }
   const [guest,peer,ai,design,cloud]=people;
   const h=await Hackathon.create({title:'[DEMO] Campus Innovate',description:'Fictional practice event. Explore matchmaking, tasks, and team collaboration.',themes:['Education','AI'],teamSize:{min:1,max:5},startDate:new Date(Date.now()+86400000),endDate:new Date(Date.now()+30*86400000),location:'Online (demo)',prizePool:'No real prize',createdBy:guest._id,participants:people.map(u=>u._id)});
   const h2=await Hackathon.create({title:'[DEMO] GreenTech Challenge',description:'Fictional sustainability practice event. Try accepting an invitation.',themes:['Sustainability','Design'],teamSize:{min:1,max:5},startDate:new Date(Date.now()+7*86400000),endDate:new Date(Date.now()+35*86400000),location:'Online (demo)',prizePool:'No real prize',createdBy:design._id,participants:people.map(u=>u._id)});
   const past=await Hackathon.create({title:'[DEMO] Open Campus Sprint',description:'Fictional completed practice event used to illustrate participation history.',themes:['Education','Open Source'],teamSize:{min:1,max:5},startDate:new Date(Date.now()-60*86400000),endDate:new Date(Date.now()-58*86400000),location:'Online (demo)',prizePool:'No real prize',createdBy:peer._id,participants:people.map(u=>u._id),isActive:false});
   const pastTeam=await Team.create({name:'[DEMO] Open Campus Collective',hackathonId:past._id,leader:peer._id,members:people.map(u=>u._id),requiredSkills:['React','Node.js','Python','Figma','Docker'],description:'Fictional past team from the completed practice sprint.',isOpen:false,archivedAt:past.endDate});
   await Hackathon.updateOne({_id:past._id},{$addToSet:{teams:pastTeam._id}});
   await User.updateMany({_id:{$in:people.map(u=>u._id)}},{$addToSet:{teams:pastTeam._id}});
   const team=await Team.create({name:'[DEMO] Campus Builders',hackathonId:h._id,leader:guest._id,members:[guest._id,peer._id],requiredSkills:['React','Node.js','MongoDB','Python','Figma'],description:'Your private practice team.',chatMessages:[{sender:peer._id,message:'Welcome! Try sending a message or moving a task on the board.'}]});
   const other=await Team.create({name:'[DEMO] GreenSpark',hackathonId:h2._id,leader:design._id,members:[design._id],requiredSkills:['Figma','Docker','Python'],invitations:[{user:guest._id}]});
   await Hackathon.updateOne({_id:h._id},{$addToSet:{teams:team._id}});
   await Hackathon.updateOne({_id:h2._id},{$addToSet:{teams:other._id}});
   await User.updateMany({_id:{$in:people.map(u=>u._id)}},{$addToSet:{hackathonsParticipated:{$each:[h._id,h2._id,past._id]}}});
   await User.updateMany({_id:{$in:[guest._id,peer._id]}},{$addToSet:{teams:team._id}});
   await User.updateOne({_id:design._id},{$addToSet:{teams:other._id}});
   await mongoose.model('Task').create([
    {team:team._id,title:'Interview sample users',status:'done',priority:'high',assignee:guest._id},
    {team:team._id,title:'Design dashboard wireframes',status:'inprogress',priority:'medium',assignee:guest._id},
    {team:team._id,title:'Build prototype API',status:'review',priority:'high',assignee:peer._id},
    {team:team._id,title:'Prepare demo presentation',status:'todo',priority:'medium'}
   ]);
   await mongoose.model('Project').create({title:'[DEMO] CampusConnect Prototype',description:'Fictional portfolio example. Try publishing or deleting your own project.',techStack:['React','Node.js'],tags:['Demo','Education'],team:team._id,hackathon:h._id,createdBy:guest._id});
   const samples=[
    [peer,'Campus API Toolkit','A fictional REST API prototype for student clubs, with event registration and MongoDB-backed records.',['Node.js','MongoDB','REST APIs'],'API Design Practice'],
    [ai,'StudyLens Learning Assistant','A fictional learning assistant prototype using Python to classify practice topics and surface relevant study material.',['Python','Machine Learning'],'Applied ML Prototype'],
    [design,'Accessible Campus UI Kit','A fictional component library featuring accessible navigation, mobile layouts and a design-token system.',['Figma','UI/UX','CSS'],'Accessible Design Practice'],
    [cloud,'GreenDeploy Pipeline','A fictional containerized build-and-release workflow for a student sustainability project.',['Docker','AWS'],'Container Deployment Practice']
   ];
   for(const [person,title,description,techStack,achievement] of samples){
    await mongoose.model('Project').create({title:'[DEMO] '+title,description,techStack,tags:['Demo','Prior work'],hackathon:past._id,team:pastTeam._id,createdBy:person._id,createdAt:past.endDate});
    await User.updateOne({_id:person._id},{$push:{achievements:{title:'[DEMO] '+achievement,description:'Fictional example of a completed learning milestone from Open Campus Sprint. Not a real award or certification.',type:'project',date:past.endDate}}});
   }
   const jti=randomUUID();await Session.create({_id:jti,user:guest._id,expiresAt});
   const token=jwt.sign({id:guest._id,demo:id,exp},process.env.JWT_SECRET,{algorithm:'HS256',jwtid:jti});
   return {_id:guest._id,name:guest.name,email:guest.email,skills:guest.skills,isDemo:true,demoEndsAt:expiresAt,token};
  });
  res.status(201).json(result);
 }catch(e){next(e)}finally{provisioning--}
}
module.exports={demo};
