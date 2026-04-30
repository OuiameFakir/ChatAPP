const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';

jest.mock('../models/User');
const User = require('../models/User');
const authRouter = require('../routes/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

describe('POST /api/auth/register', () => {
  afterEach(() => jest.clearAllMocks());

  test('400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'a' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('All fields are required');
  });

  test('409 when username or email already taken', async () => {
    User.findOne.mockResolvedValue({ _id: 'existing' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'taken', email: 'taken@test.com', password: 'pass123' });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Username or email already taken');
  });

  test('201 and returns token on success', async () => {
    User.findOne.mockResolvedValue(null);
    const fakeUser = { _id: 'newid', username: 'newuser', email: 'new@test.com' };
    User.create.mockResolvedValue(fakeUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'newuser', email: 'new@test.com', password: 'pass123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    const decoded = jwt.verify(res.body.token, 'test_secret');
    expect(decoded.id).toBe('newid');
  });

  test('500 returns generic message, not raw error', async () => {
    User.findOne.mockRejectedValue(new Error('DB exploded with secrets'));
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'u', email: 'e@e.com', password: 'p123456' });
    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Something went wrong');
    expect(res.body.message).not.toContain('secrets');
  });
});

describe('POST /api/auth/login', () => {
  afterEach(() => jest.clearAllMocks());

  test('400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@a.com' });
    expect(res.status).toBe(400);
  });

  test('401 when user not found', async () => {
    User.findOne.mockResolvedValue(null);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'no@test.com', password: 'pass123' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid credentials');
  });

  test('401 when password is wrong', async () => {
    User.findOne.mockResolvedValue({ comparePassword: jest.fn().mockResolvedValue(false) });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@test.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid credentials');
  });

  test('200 and returns token on valid credentials', async () => {
    const fakeUser = { _id: 'uid1', username: 'user1', comparePassword: jest.fn().mockResolvedValue(true) };
    User.findOne.mockResolvedValue(fakeUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@test.com', password: 'correctpass' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});
