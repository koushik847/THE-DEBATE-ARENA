const Message = require('../models/Message');
const { summarizeDebate } = require('../utils/aiBot');

// @desc    Get all messages for a room
// @route   GET /api/messages/:roomId
// @access  Public
exports.getMessagesByRoom = async (req, res) => {
  try {
    const messages = await Message.find({ roomId: req.params.roomId })
      .sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get AI summary for a debate room
// @route   GET /api/messages/:roomId/summarize
// @access  Private
exports.getDebateSummary = async (req, res) => {
  try {
    const messages = await Message.find({ roomId: req.params.roomId }).sort({ timestamp: 1 });
    if (messages.length === 0) {
      return res.json({ summary: "No messages to summarize yet." });
    }
    
    const summary = await summarizeDebate(messages);
    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Post a new message
// @route   POST /api/messages
// @access  Private
exports.postMessage = async (req, res) => {
  try {
    const { roomId, message, isAI = false, sentiment = 'neutral' } = req.body;

    const newMessage = await Message.create({
      roomId,
      userId: req.user.id,
      username: req.user.username,
      message,
      isAI,
      sentiment,
    });

    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
