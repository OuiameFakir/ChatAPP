const router = require('express').Router();
const Message = require('../models/Message');
const Room = require('../models/Room');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET /api/messages/:roomId?limit=50&before=<messageId>
router.get('/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const before = req.query.before;

    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const query = { room: roomId };
    if (before) {
      const pivot = await Message.findOne({ _id: before, room: roomId });
      if (!pivot) return res.status(400).json({ message: 'Invalid message reference' });
      query.createdAt = { $lt: pivot.createdAt };
    }

    const messages = await Message.find(query)
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Return oldest-first for rendering
    res.json({ messages: messages.reverse() });
  } catch (err) {
    console.error('Messages route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
