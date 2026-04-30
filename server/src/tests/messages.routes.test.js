const request = require('supertest');
const express = require('express');

process.env.JWT_SECRET = 'test_secret';

jest.mock('../models/Room');
jest.mock('../models/Message');
jest.mock('../middleware/auth', () => ({
  protect: (req, _res, next) => { req.user = { _id: 'user1', username: 'tester' }; next(); },
}));
const Room = require('../models/Room');
const Message = require('../models/Message');

const messagesRouter = require('../routes/messages');

const app = express();
app.use(express.json());
app.use('/api/messages', messagesRouter);

describe('GET /api/messages/:roomId', () => {
  afterEach(() => jest.clearAllMocks());

  test('404 when room not found', async () => {
    Room.findById.mockResolvedValue(null);
    const res = await request(app).get('/api/messages/badroom');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Room not found');
  });

  test('returns messages in chronological order', async () => {
    Room.findById.mockResolvedValue({ _id: 'r1' });
    const fakeMessages = [
      { _id: 'm1', content: 'first', createdAt: '2024-01-01' },
      { _id: 'm2', content: 'second', createdAt: '2024-01-02' },
    ];
    Message.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([...fakeMessages].reverse()),
    });
    const res = await request(app).get('/api/messages/r1');
    expect(res.status).toBe(200);
    expect(res.body.messages[0]._id).toBe('m1');
  });

  test('400 when before message does not belong to room', async () => {
    Room.findById.mockResolvedValue({ _id: 'r1' });
    Message.findOne.mockResolvedValue(null);
    const res = await request(app).get('/api/messages/r1?before=someotherid');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid message reference');
  });

  test('clamps limit to max 100', async () => {
    Room.findById.mockResolvedValue({ _id: 'r1' });
    let capturedLimit;
    Message.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockImplementation((l) => { capturedLimit = l; return Promise.resolve([]); }),
    });
    await request(app).get('/api/messages/r1?limit=9999');
    expect(capturedLimit).toBe(100);
  });

  test('500 returns generic message not raw error', async () => {
    Room.findById.mockRejectedValue(new Error('internal db secret error'));
    const res = await request(app).get('/api/messages/r1');
    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Something went wrong');
    expect(res.body.message).not.toContain('secret');
  });
});
