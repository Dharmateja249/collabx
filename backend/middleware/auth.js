const jwt=require('jsonwebtoken');
const User=require('../models/User');
const Session=require('../models/Session');
const protect=async(req,res,next)=>{
 const header=req.headers.authorization||'';
 if(!header.startsWith('Bearer '))return res.status(401).json({message:'Not authorized, no token'});
 let decoded;
 try{decoded=jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});}
 catch{return res.status(401).json({message:'Invalid or expired session'});}
 if(typeof decoded.jti!=='string')return res.status(401).json({message:'Session expired. Sign in again.'});
 try{
  const session=await Session.exists({_id:decoded.jti,user:decoded.id,expiresAt:{$gt:new Date()}});
  if(!session)return res.status(401).json({message:'Session expired. Sign in again.'});
  req.user=await User.findById(decoded.id).select('-password');
  if(!req.user)return res.status(401).json({message:'User not found'});
  req.sessionId=decoded.jti;next();
 }catch(e){next(e)}
};
module.exports={protect};
