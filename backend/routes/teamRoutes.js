const express = require('express');
const router  = express.Router();
const {
  createTeam, getTeams, getTeamById,
  requestToJoin, handleJoinRequest,
  getChatHistory, inviteToTeam,
} = require('../controllers/teamController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/').get(getTeams).post(createTeam);
router.get('/:id', getTeamById);
router.post('/:id/request', requestToJoin);
router.put('/:id/requests/:requestId', handleJoinRequest);
router.get('/:id/chat', getChatHistory);
router.post('/:id/invite', inviteToTeam);

module.exports = router;
