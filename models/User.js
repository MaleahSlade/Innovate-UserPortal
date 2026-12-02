import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

// One schema, two ways in: local (password) or GitHub (githubId).
// Email is the glue that links the two identities together.
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional now: GitHub-only users never set a password
    password: { type: String, minlength: 6 },
    // sparse = many users can have NO githubId without clashing on "unique"
    githubId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

// A user needs at least ONE way to log in
userSchema.pre('validate', function () {
  if (!this.password && !this.githubId) {
    this.invalidate('password', 'A user needs either a password or a GitHub account.');
  }
});

// Hash the password if it is new or changed (skipped for GitHub-only users)
userSchema.pre('save', async function () {
  if (!this.password || !this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare a typed-in password with the stored hash
userSchema.methods.isCorrectPassword = function (password) {
  if (!this.password) return false; // GitHub-only account, no local password
  return bcrypt.compare(password, this.password);
};

// Never leak the hash: strip it any time a user is turned into JSON
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
