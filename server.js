import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import passport from './config/passport.js';
import userRoutes from './routes/userRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use(passport.initialize()); // no sessions: we use JWTs

app.use('/api/users', userRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
