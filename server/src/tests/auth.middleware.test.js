const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';

jest.mock('../models/User');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('protect middleware', () => {
  afterEach(() => jest.clearAllMocks());

  test('rejects request with no authorization header', async () => {
    const req = { headers: {} };
    const res = mockRes();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Not authorized, token missing' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects request with malformed authorization header', async () => {
    const req = { headers: { authorization: 'NotBearer token' } };
    const res = mockRes();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects request with invalid token', async () => {
    const req = { headers: { authorization: 'Bearer bad.token.here' } };
    const res = mockRes();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Not authorized, invalid token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects when user no longer exists in DB', async () => {
    const token = jwt.sign({ id: 'fakeid123' }, 'test_secret');
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'User not found' });
    expect(next).not.toHaveBeenCalled();
  });

  test('calls next() and sets req.user with valid token', async () => {
    const fakeUser = { _id: 'abc123', username: 'testuser' };
    const token = jwt.sign({ id: fakeUser._id }, 'test_secret');
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(fakeUser) });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    const next = jest.fn();
    await protect(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.user).toBe(fakeUser);
  });
});
