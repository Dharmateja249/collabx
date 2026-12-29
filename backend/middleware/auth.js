const jwt=require('jsonwebtoken');
const User=require('../models/User');
const Session=require('../models/Session');
const {run,tokenScope,sharedDemoEmail}=require('../services/demoScope');
const protect=async(req,res,next)=>{
 const header=req.headers.authorization||'';
 if(!header.startsWith('Bearer '))return res.status(401).json({message:'Not authorized, no token'});
 let decoded;
 try{decoded=jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});}
 catch{return res.status(401).json({message:'Invalid or expired session'});}
 if(typeof decoded.jti!=='string')return res.status(401).json({message:'Session expired. Sign in again.'});
 try{
  const scope=tokenScope(decoded);
  return await run(scope,async()=>{
  const session=await Session.exists({_id:decoded.jti,user:decoded.id,expiresAt:{$gt:new Date()}});
  if(!session)return res.status(401).json({message:'Session expired. Sign in again.'});
  req.user=await User.findById(decoded.id).select('-password');
  if(!req.user||sharedDemoEmail(req.user.email))return res.status(401).json({message:'User not found'});
  if(scope&&!['GET','HEAD','OPTIONS'].includes(req.method)&&req.path!=='/logout'){
   const usage=await Session.updateOne({_id:decoded.jti,user:decoded.id,expiresAt:{$gt:new Date()},demoWrites:{$lt:100}},{$inc:{demoWrites:1}});
   if(!usage.modifiedCount)return res.status(429).json({message:'Demo write limit reached. Start a new demo or create an account.'});
  }
  req.sessionId=decoded.jti;req.demoScope=scope;next();
  });
 }catch(e){next(e)}
};
module.exports={protect};
