const express = require('express');
const router  = express.Router();
const {
  createHackathon,
  getHackathons,
  getHackathonById,
  joinHackathon,
  leaveHackathon,
} = require('../controllers/hackathonController');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET  /api/hackathons        — list all
// POST /api/hackathons        — create
router.route('/').get(getHackathons).post(createHackathon);

// GET  /api/hackathons/:id    — get one
router.get('/:id', getHackathonById);

// POST /api/hackathons/:id/join
router.post('/:id/join', joinHackathon);

// POST /api/hackathons/:id/leave
router.post('/:id/leave', leaveHackathon);

module.exports = router;
