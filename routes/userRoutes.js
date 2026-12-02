import express from 'express';
import User from '../models/User.js';
import passport from '../config/passport.js';
import { signToken } from '../utils/auth.js';

const router = express.Router();

// POST /api/users/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required.' });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with that email already exists.' });
    }
    const user = await User.create({ username, email, password }); // pre-save hook hashes it
    res.status(201).json(user); // toJSON strips the password
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

// POST /api/users/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    // Same message for "no user", "GitHub-only user" and "wrong password"
    if (!user || !(await user.isCorrectPassword(password))) {
      return res.status(400).json({ message: 'Incorrect email or password.' });
    }
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

// GET /api/users/auth/github  -> bounce the user over to GitHub
router.get('/auth/github', passport.authenticate('github', { scope: ['user:email'], session: false }));

// GET /api/users/auth/github/callback  -> GitHub sends them back here
router.get(
  '/auth/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/api/users/auth/failure' }),
  (req, res) => {
    const token = signToken(req.user);
    const clientUrl = process.env.CLIENT_REDIRECT_URL || '/api/users/auth/success';
    res.redirect(`${clientUrl}?token=${token}`);
  }
);

// Landing spots so the flow is testable without a front end
router.get('/auth/success', (req, res) => res.json({ token: req.query.token }));
router.get('/auth/failure', (req, res) => res.status(401).json({ message: 'GitHub login failed.' }));

export default router;
