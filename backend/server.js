require('dotenv').config();
const express  = require('express');
const http     = require('http');
const path = require('node:path');
const fs = require('node:fs');
const cors     = require('cors');
const { Server } = require('socket.io');

const mongoose = require('mongoose');
const {plugin,run,tokenScope,sharedDemoEmail}=require('./services/demoScope');
mongoose.plugin(plugin);
const connectDB          = require('./config/db');
const authRoutes         = require('./routes/authRoutes');
const userRoutes         = require('./routes/userRoutes');
const hackathonRoutes    = require('./routes/hackathonRoutes');
const teamRoutes         = require('./routes/teamRoutes');
const { errorHandler }   = require('./middleware/errorHandler');
const Team = require('./models/Team');
const User = require('./models/User');
const Session = require('./models/Session');
const jwt = require('jsonwebtoken');

// ── Connect to MongoDB ──────────────────────────────────────────────────────


// ── Express Setup ───────────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);

// ── Socket.io Setup ─────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// ── Middlewares ──────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.disable('x-powered-by');
if(process.env.TRUST_PROXY_HOPS){
 const hops=Number(process.env.TRUST_PROXY_HOPS);
 if(!Number.isInteger(hops)||hops<1||hops>5)throw new Error('Invalid TRUST_PROXY_HOPS');
 app.set('trust proxy',hops);
}
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'});
 next();
});
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/hackathons', hackathonRoutes);
app.use('/api/teams',      teamRoutes);
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));

// Health check
app.get('/api/health', (req, res) => {const ready=mongoose.connection.readyState===1;res.status(ready?200:503).json({status:ready?'OK':'UNAVAILABLE',timestamp:new Date()});});

// ── Socket.io — Real-time Team Chat ─────────────────────────────────────────
// Each team has its own socket room identified by teamId.
// Messages are persisted to the Team.chatMessages array in MongoDB.
io.use(async (socket, next) => {
  try {
    const decoded = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const scope=tokenScope(decoded);
    return await run(scope,async()=>{
    if(typeof decoded.jti!=='string'||!await Session.exists({_id:decoded.jti,user:decoded.id,expiresAt:{$gt:new Date()}}))return next(new Error('Unauthorized'));
    socket.data.sessionId=decoded.jti;
    socket.data.expiresAt=decoded.exp*1000;
    const user = await User.findById(decoded.id).select('name email');
    if (!user||sharedDemoEmail(user.email)) return next(new Error('Unauthorized'));
    socket.data.user = user;
    socket.data.scope=scope;
    socket.data.teamIds=(await Team.find({members:user._id,archivedAt:null}).select('_id').lean()).map(t=>String(t._id));
    next();
    });
  } catch { next(new Error('Unauthorized')); }
});
io.on('connection', (socket) => {
  const user = socket.data.user;
  const membership = teamId => ({ _id: teamId, members:user._id,archivedAt:null });
  socket.join('user_' + user.id);
  socket.join('session_'+socket.data.sessionId);
  if(socket.data.teamIds.length)socket.join(socket.data.teamIds);
  const expiry=setTimeout(()=>socket.disconnect(true),Math.max(0,socket.data.expiresAt-Date.now()));
  socket.on('disconnect',()=>clearTimeout(expiry));
  socket.on('join_team', (teamId,ack) => run(socket.data.scope,async()=>{
    const reply=typeof ack==='function'?ack:()=>{};
    try {
      if (typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId) || !await Team.exists(membership(teamId)))return reply({error:'Forbidden'});
      await socket.join(teamId);reply({ok:true});
    } catch (err) { console.error('Room join failed',err.message);reply({error:'Unable to join chat'}); }
  }));
  socket.on('send_message', (payload, ack) => run(socket.data.scope,async()=>{
    const reply = typeof ack === 'function' ? ack : () => {};
    try {
      if(!await Session.exists({_id:socket.data.sessionId,user:user._id,expiresAt:{$gt:new Date()}})){reply({error:'Session expired'});return socket.disconnect(true);}
      const { teamId, message } = payload || {};
      if (typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId) || typeof message !== 'string' || !message.trim() || message.length > 4000) return reply({ error: 'Invalid message' });
      if(socket.data.scope){
        const usage=await Session.updateOne({_id:socket.data.sessionId,user:user._id,expiresAt:{$gt:new Date()},demoWrites:{$lt:100}},{$inc:{demoWrites:1}});
        if(!usage.modifiedCount)return reply({error:'Demo write limit reached'});
      }
      const sentAt = new Date();
      const result = await Team.updateOne(membership(teamId), { $push: { chatMessages: { sender: user._id, message: message.trim(), sentAt } } });
      if (!result.matchedCount) return reply({ error: 'Forbidden' });
      io.to(teamId).emit('receive_message', { teamId, senderId: user.id, senderName: user.name, message: message.trim(), sentAt });
      reply({ ok: true });
    } catch (err) { console.error('Message failed', err.message); reply({ error: 'Message failed' }); }
  }));
  socket.on('leave_team', teamId => { if (typeof teamId === 'string' && mongoose.isValidObjectId(teamId)) socket.leave(teamId); });
});

app.use('/api',(req,res)=>res.status(404).json({message:'API route not found'}));
if(process.env.SERVE_FRONTEND==='true'){
 const build=path.resolve(__dirname,'../frontend/build');
 if(!fs.existsSync(path.join(build,'index.html')))throw new Error('Frontend build missing');
 app.use(express.static(build,{index:false}));
 app.get('*',(req,res)=>{res.set('Cache-Control','no-store');res.sendFile(path.join(build,'index.html'));});
}
// ── Error Handler (must be last) ─────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 6050;
async function start() {
  if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('JWT_SECRET and MONGO_URI are required');
  if(process.env.NODE_ENV==='production'&&Buffer.byteLength(process.env.JWT_SECRET)<32)throw new Error('Production JWT_SECRET must be at least 32 bytes');
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map(model=>model.init()));
  server.listen(PORT, () => console.log(`CollabX listening on ${PORT}`));
}
start().catch(err => { console.error(err.message); process.exit(1); });

// Export io so controllers can emit events
module.exports = { io };
