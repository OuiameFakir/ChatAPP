const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';

jest.mock('../models/Room');
jest.mock('../models/User');
jest.mock('../middleware/auth', () => ({
  protect: (req, _res, next) => { req.user = { _id: 'user1', username: 'tester' }; next(); },
}));
const Room = require('../models/Room');

const roomsRouter = require('../routes/rooms');

const app = express();
app.use(express.json());
app.use('/api/rooms', roomsRouter);

describe('GET /api/rooms', () => {
  afterEach(() => jest.clearAllMocks());

  test('returns rooms list', async () => {
    const fakeRooms = [{ _id: 'r1', name: 'general' }];
    Room.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue(fakeRooms),
    });
    const res = await request(app).get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.body.rooms).toEqual(fakeRooms);
  });
});

describe('POST /api/rooms', () => {
  afterEach(() => jest.clearAllMocks());

  test('400 when name is missing', async () => {
    const res = await request(app).post('/api/rooms').send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Room name is required');
  });

  test('409 when room name taken', async () => {
    Room.findOne.mockResolvedValue({ _id: 'existing' });
    const res = await request(app).post('/api/rooms').send({ name: 'general' });
    expect(res.status).toBe(409);
  });

  test('201 creates room successfully', async () => {
    Room.findOne.mockResolvedValue(null);
    const fakeRoom = { _id: 'newroom', name: 'coolroom', populate: jest.fn().mockResolvedValue() };
    Room.create.mockResolvedValue(fakeRoom);
    const res = await request(app).post('/api/rooms').send({ name: 'coolroom' });
    expect(res.status).toBe(201);
  });
});

describe('POST /api/rooms/:id/join', () => {
  afterEach(() => jest.clearAllMocks());

  test('404 when room not found', async () => {
    Room.findById.mockResolvedValue(null);
    const res = await request(app).post('/api/rooms/badid/join');
    expect(res.status).toBe(404);
  });

  test('403 when joining a private room as non-member', async () => {
    Room.findById.mockResolvedValue({
      _id: 'r1',
      isPrivate: true,
      members: [{ toString: () => 'otheruser' }],
      save: jest.fn(),
      populate: jest.fn().mockResolvedValue(),
    });
    const res = await request(app).post('/api/rooms/r1/join');
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Cannot join a private room');
  });

  test('200 joins public room successfully', async () => {
    const mockRoom = {
      _id: 'r1',
      isPrivate: false,
      members: [],
      save: jest.fn().mockResolvedValue(),
      populate: jest.fn().mockResolvedValue(),
    };
    mockRoom.members.some = jest.fn().mockReturnValue(false);
    Room.findById.mockResolvedValue(mockRoom);
    const res = await request(app).post('/api/rooms/r1/join');
    expect(res.status).toBe(200);
    expect(mockRoom.save).toHaveBeenCalled();
  });

  test('200 returns room without re-adding existing member', async () => {
    const mockRoom = {
      _id: 'r1',
      isPrivate: false,
      members: [{ toString: () => 'user1' }],
      save: jest.fn(),
      populate: jest.fn().mockResolvedValue(),
    };
    mockRoom.members.some = jest.fn().mockReturnValue(true);
    Room.findById.mockResolvedValue(mockRoom);
    const res = await request(app).post('/api/rooms/r1/join');
    expect(res.status).toBe(200);
    expect(mockRoom.save).not.toHaveBeenCalled();
  });
});
