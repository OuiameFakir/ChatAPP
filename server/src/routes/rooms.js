const router = require('express').Router();
const Room = require('../models/Room');
const { protect } = require('../middleware/auth');

// All routes require auth
router.use(protect);

// GET /api/rooms — list all public rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await Room.find({ isPrivate: false })
      .populate('createdBy', 'username avatar')
      .sort({ createdAt: -1 });
    res.json({ rooms });
  } catch (err) {
    console.error('Rooms route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/rooms — create a room
router.post('/', async (req, res) => {
  try {
    const { name, description, isPrivate } = req.body;
    if (!name) return res.status(400).json({ message: 'Room name is required' });

    const exists = await Room.findOne({ name });
    if (exists) return res.status(409).json({ message: 'Room name already taken' });

    const room = await Room.create({
      name,
      description,
      isPrivate: !!isPrivate,
      createdBy: req.user._id,
      members: [req.user._id],
    });

    await room.populate('createdBy', 'username avatar');
    res.status(201).json({ room });
  } catch (err) {
    console.error('Rooms route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// GET /api/rooms/:id
router.get('/:id', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('createdBy', 'username avatar')
      .populate('members', 'username avatar isOnline');
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json({ room });
  } catch (err) {
    console.error('Rooms route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/rooms/:id/join
router.post('/:id/join', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const isMember = room.members.some((m) => m.toString() === req.user._id.toString());
    if (room.isPrivate && !isMember)
      return res.status(403).json({ message: 'Cannot join a private room' });

    if (!isMember) {
      room.members.push(req.user._id);
      await room.save();
    }

    await room.populate('createdBy', 'username avatar');
    await room.populate('members', 'username avatar isOnline');
    res.json({ room });
  } catch (err) {
    console.error('Rooms route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/rooms/:id/leave
router.post('/:id/leave', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    room.members = room.members.filter((m) => m.toString() !== req.user._id.toString());
    await room.save();
    res.json({ message: 'Left room' });
  } catch (err) {
    console.error('Rooms route error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
