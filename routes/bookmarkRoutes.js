import express from 'express';
import mongoose from 'mongoose';
import Bookmark from '../models/Bookmark.js';
import { authMiddleware } from '../utils/auth.js';

const router = express.Router();

// AUTHENTICATION: every bookmark route needs a valid token
router.use(authMiddleware);

// AUTHORIZATION: load the bookmark and make sure the logged-in user owns it
const checkOwnership = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid bookmark id.' });
    }
    const bookmark = await Bookmark.findById(req.params.id);
    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found.' });
    }
    if (bookmark.user.toString() !== req.user._id) {
      return res.status(403).json({ message: 'Not authorized to access this bookmark.' });
    }
    req.bookmark = bookmark;
    next();
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
};

// POST /api/bookmarks  (owner comes from the token, never from the body)
router.post('/', async (req, res) => {
  try {
    const { title, url, description, tags } = req.body;
    if (!title || !url) {
      return res.status(400).json({ message: 'Title and url are required.' });
    }
    const bookmark = await Bookmark.create({ title, url, description, tags, user: req.user._id });
    res.status(201).json(bookmark);
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

// GET /api/bookmarks  (only MY bookmarks)
router.get('/', async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(bookmarks);
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

// GET /api/bookmarks/:id
router.get('/:id', checkOwnership, (req, res) => res.json(req.bookmark));

// PUT /api/bookmarks/:id
router.put('/:id', checkOwnership, async (req, res) => {
  try {
    const { title, url, description, tags } = req.body;
    // Whitelist the fields so nobody can sneak in a new "user" owner
    if (title !== undefined) req.bookmark.title = title;
    if (url !== undefined) req.bookmark.url = url;
    if (description !== undefined) req.bookmark.description = description;
    if (tags !== undefined) req.bookmark.tags = tags;
    await req.bookmark.save();
    res.json(req.bookmark);
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

// DELETE /api/bookmarks/:id
router.delete('/:id', checkOwnership, async (req, res) => {
  try {
    await req.bookmark.deleteOne();
    res.json({ message: 'Bookmark deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong.', error: err.message });
  }
});

export default router;
