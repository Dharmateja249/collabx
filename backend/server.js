require('dotenv').config();
const express  = require('express');
const http     = require('http');
const cors     = require('cors');
const { Server } = require('socket.io');

const connectDB          = require('./config/db');
const authRoutes         = require('./routes/authRoutes');
const userRoutes         = require('./routes/userRoutes');
const hackathonRoutes    = require('./routes/hackathonRoutes');
const teamRoutes         = require('./routes/teamRoutes');
const { errorHandler }   = require('./middleware/errorHandler');
const Team               = require('./models/Team');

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
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/hackathons', hackathonRoutes);
app.use('/api/teams',      teamRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));

// ── Socket.io — Real-time Team Chat ─────────────────────────────────────────
// Each team has its own socket room identified by teamId.
// Messages are persisted to the Team.chatMessages array in MongoDB.
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // User joins a team room
  socket.on('join_team', (teamId) => {
    socket.join(teamId);
    console.log(`   → joined room: ${teamId}`);
  });

  // User sends a message
  socket.on('send_message', async ({ teamId, senderId, senderName, message }) => {
    try {
      // Persist message to DB
      const team = await Team.findById(teamId);
      if (team) {
        team.chatMessages.push({ sender: senderId, message });
        await team.save();
      }

      // Broadcast to all room members
      io.to(teamId).emit('receive_message', {
        senderId,
        senderName,
        message,
        sentAt: new Date(),
      });
    } catch (err) {
      console.error('Socket message error:', err.message);
    }
  });

  // User leaves the room
  socket.on('leave_team', (teamId) => {
    socket.leave(teamId);
  });

  // Join personal room for join request notifications
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// ── Error Handler (must be last) ─────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 6050;
async function start() {
  if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('JWT_SECRET and MONGO_URI are required');
  await connectDB();
  server.listen(PORT, () => console.log(`CollabX listening on ${PORT}`));
}
start().catch(err => { console.error(err.message); process.exit(1); });

// Export io so controllers can emit events
module.exports = { io };
