const express = require('express');
const { toggleFollow, getLeaderboard, getUserProfile } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/leaderboard', getLeaderboard);
router.get('/:username', getUserProfile);
router.post('/:id/follow', protect, toggleFollow);

module.exports = router;
