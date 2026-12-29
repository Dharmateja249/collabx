const jwt = require('jsonwebtoken');
const {randomUUID}=require('node:crypto');
const Session=require('../models/Session');
const User = require('../models/User');
const {sharedDemoEmail}=require('../services/demoScope');
const { isValidEmail } = require('../middleware/validateEmail');

const generateToken = async (id) => {
 const jti=randomUUID();
 const token=jwt.sign({id},process.env.JWT_SECRET,{expiresIn:'1d',algorithm:'HS256',jwtid:jti});
 await Session.create({_id:jti,user:id,expiresAt:new Date(Date.now()+86400000)});
 return token;
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, college } = req.body;

    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }

    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and at most 72 UTF-8 bytes' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address (e.g. name@gmail.com)' });
    }

    const domain = email.split('@')[1].toLowerCase();
    const blocked = ['test.com', 'fake.com', 'invalid.com', 'temp.com', 'example.com'];
    if (blocked.includes(domain)) {
      return res.status(400).json({ message: 'Please use a real email address' });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password,
      college,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      college: user.college,
      skills: user.skills,
      token: await generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if(sharedDemoEmail(email))return res.status(401).json({message:'Use Try Demo for a private demo workspace.'});
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      college: user.college,
      skills: user.skills,
      availability: user.availability,
      token: await generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('hackathonsParticipated', 'title startDate endDate')
      .populate('teams', 'name hackathonId');
    res.json({...user.toObject(),isDemo:Boolean(req.demoScope),...(req.demoScope?{demoEndsAt:req.demoScope.expiresAt}:{})});
  } catch (error) {
    next(error);
  }
};

const logout=async(req,res,next)=>{
 try{
  await Session.deleteOne({_id:req.sessionId,user:req.user._id});
  require('../server').io.in('session_'+req.sessionId).disconnectSockets(true);
  res.json({message:'Signed out'});
 }catch(e){next(e)}
};
module.exports = { register, login, getMe, logout };
