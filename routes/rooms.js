const express = require('express');
const router = express.Router();
const { getRooms, createRoom, getRoomById } = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(getRooms)
  .post(protect, createRoom);

router.get('/:id', getRoomById);

module.exports = router;
