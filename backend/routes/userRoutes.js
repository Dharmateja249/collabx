const express = require('express');
const router  = express.Router();
const { getAllUsers, getUserById, updateProfile, recommendTeammates } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// All user routes are protected
router.use(protect);

// GET  /api/users            — browse all users (filter by ?skill=React)
router.get('/', getAllUsers);

// GET  /api/users/recommend  — get AI skill-match recommendations
router.get('/recommend', recommendTeammates);
router.get('/matchmaking',require('../controllers/matchmakingController').matchmaking);

// GET  /api/users/:id        — view any user's profile
router.get('/:id', getUserById);

// PUT  /api/users/profile    — update own profile
router.put('/profile', updateProfile);

module.exports = router;
