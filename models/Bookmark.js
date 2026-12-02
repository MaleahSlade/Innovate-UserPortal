import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    tags: [{ type: String, trim: true }],
    // The owner. This one field powers the whole authorization story.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Bookmark', bookmarkSchema);
