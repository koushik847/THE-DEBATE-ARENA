require('dotenv').config();
const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(express.json());
app.use(cors());

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, '../frontend')));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.log('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('../routes/auth'));
app.use('/api/rooms', require('../routes/rooms'));
app.use('/api/messages', require('../routes/messages'));

// Basic error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

const { analyzeMessage } = require('../utils/aiBot');
const Message = require('../models/Message');
const Room = require('../models/Room');

// Socket.io logic
io.on('connection', (socket) => {
  console.log('New WebSocket connection');

  socket.on('joinRoom', async ({ roomId, username }) => {
    socket.join(roomId);
    console.log(`${username} joined room: ${roomId}`);
    
    // Notify others in the room
    socket.to(roomId).emit('message', {
      username: 'System',
      message: `${username} has joined the debate!`,
      timestamp: new Date(),
      isAI: false,
      system: true
    });
  });

  socket.on('chatMessage', async ({ roomId, userId, username, message }) => {
    try {
      // Get room info for AI context
      const room = await Room.findById(roomId);
      const topic = room ? room.topic : 'General Debate';

      // Save user message to database
      const userMsg = await Message.create({
        roomId,
        userId,
        username,
        message,
        isAI: false
      });

      // Broadcast user message to the room
      io.to(roomId).emit('message', {
        _id: userMsg._id,
        username,
        message,
        timestamp: userMsg.timestamp,
        isAI: false
      });

      // Trigger AI moderation and analysis
      const analysis = await analyzeMessage(message, topic);

      // Save AI analysis results (sentiment) to the user message
      userMsg.sentiment = analysis.sentiment;
      await userMsg.save();

      // If toxic, send a warning
      if (analysis.isToxic && analysis.warning) {
        io.to(roomId).emit('message', {
          username: 'Moderator Bot 🤖',
          message: `@${username}, ${analysis.warning}`,
          timestamp: new Date(),
          isAI: true,
          type: 'warning'
        });
      }

      // Send AI suggestion to the user
      if (analysis.suggestion) {
        // Send suggestion only to the specific user who sent the message
        socket.emit('message', {
          username: 'Moderator Bot 🤖',
          message: `Tip for @${username}: ${analysis.suggestion}`,
          timestamp: new Date(),
          isAI: true,
          type: 'suggestion'
        });
      }

      // Broadcast updated sentiment stats to the room (for the Insights Panel)
      const messages = await Message.find({ roomId });
      const stats = {
        totalMessages: messages.length,
        sentimentCounts: {
          positive: messages.filter(m => m.sentiment === 'positive').length,
          negative: messages.filter(m => m.sentiment === 'negative').length,
          neutral: messages.filter(m => m.sentiment === 'neutral').length,
        },
        activeUsers: [...new Set(messages.map(m => m.username))].length
      };
      io.to(roomId).emit('roomStats', stats);

    } catch (error) {
      console.error('Error handling chatMessage:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
