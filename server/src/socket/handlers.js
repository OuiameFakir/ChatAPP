const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Room = require('../models/Room');

// Track connected users: Map<socketId, { userId, username, rooms: Set }>
const connectedUsers = new Map();

/**
 * Authenticate the socket connection via JWT sent in handshake auth.
 */
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return next(new Error('User not found'));

    socket.user = user;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
};

const registerSocketHandlers = (io) => {
  // Apply auth middleware to every socket connection
  io.use(authenticateSocket);

  io.on('connection', async (socket) => {
    const user = socket.user;
    console.log(`User connected: ${user.username} (${socket.id})`);

    // Mark user online
    await User.findByIdAndUpdate(user._id, { isOnline: true, lastSeen: new Date() });
    connectedUsers.set(socket.id, { userId: user._id.toString(), username: user.username, rooms: new Set() });

    // Broadcast online status to everyone
    io.emit('user:online', { userId: user._id, username: user.username });

    // ── JOIN ROOM ──────────────────────────────────────────────
    socket.on('room:join', async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId);
        if (!room) return socket.emit('error', { message: 'Room not found' });

        socket.join(roomId);
        connectedUsers.get(socket.id)?.rooms.add(roomId);

        // Add to members if not already there
        if (!room.members.map(String).includes(user._id.toString())) {
          room.members.push(user._id);
          await room.save();
        }

        // Send recent messages as backfill
        const messages = await Message.find({ room: roomId })
          .populate('sender', 'username avatar')
          .sort({ createdAt: -1 })
          .limit(50);

        socket.emit('room:history', { roomId, messages: messages.reverse() });

        // Notify others in room
        socket.to(roomId).emit('room:userJoined', { roomId, user: { _id: user._id, username: user.username, avatar: user.avatar } });

        // Post system message
        const sysMsg = await Message.create({ content: `${user.username} joined the room`, sender: user._id, room: roomId, type: 'system' });
        await sysMsg.populate('sender', 'username avatar');
        io.to(roomId).emit('message:new', { message: sysMsg });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── LEAVE ROOM ─────────────────────────────────────────────
    socket.on('room:leave', async ({ roomId }) => {
      try {
        socket.leave(roomId);
        connectedUsers.get(socket.id)?.rooms.delete(roomId);
        socket.to(roomId).emit('room:userLeft', { roomId, userId: user._id, username: user.username });
      } catch (err) {
        socket.emit('error', { message: 'Failed to leave room' });
      }
    });

    // ── SEND MESSAGE ───────────────────────────────────────────
    socket.on('message:send', async ({ roomId, content }) => {
      try {
        if (!content?.trim()) return;
        if (content.trim().length > 2000) return socket.emit('error', { message: 'Message too long' });

        const room = await Room.findById(roomId);
        if (!room) return socket.emit('error', { message: 'Room not found' });

        const message = await Message.create({ content: content.trim(), sender: user._id, room: roomId });
        await message.populate('sender', 'username avatar');

        // Broadcast to everyone in the room (including sender)
        io.to(roomId).emit('message:new', { message });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── TYPING INDICATORS ──────────────────────────────────────
    socket.on('typing:start', ({ roomId }) => {
      socket.to(roomId).emit('typing:update', { roomId, userId: user._id, username: user.username, isTyping: true });
    });

    socket.on('typing:stop', ({ roomId }) => {
      socket.to(roomId).emit('typing:update', { roomId, userId: user._id, username: user.username, isTyping: false });
    });

    // ── DISCONNECT ─────────────────────────────────────────────
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${user.username}`);
      const userData = connectedUsers.get(socket.id);

      // Clear any lingering typing indicators for rooms this socket was in
      if (userData) {
        userData.rooms.forEach((roomId) => {
          socket.to(roomId).emit('typing:update', { roomId, userId: user._id, username: user.username, isTyping: false });
        });
      }

      // Only mark offline if user has no other active sockets
      const otherSockets = [...connectedUsers.values()].filter(
        (u) => u.userId === user._id.toString() && u !== userData
      );

      if (otherSockets.length === 0) {
        await User.findByIdAndUpdate(user._id, { isOnline: false, lastSeen: new Date() });
        io.emit('user:offline', { userId: user._id, username: user.username });
      }

      connectedUsers.delete(socket.id);
    });
  });
};

module.exports = { registerSocketHandlers };
