const express = require('express');
const router = express.Router();
const { getMessagesByRoom, postMessage, getDebateSummary } = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:roomId', getMessagesByRoom);
router.get('/:roomId/summarize', protect, getDebateSummary);
router.post('/', protect, postMessage);

module.exports = router;
