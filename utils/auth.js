import jwt from 'jsonwebtoken';

// Sign a token for a user (used by local login AND the GitHub callback)
export const signToken = (user) =>
  jwt.sign({ _id: user._id, username: user.username }, process.env.JWT_SECRET, {
    expiresIn: '2h',
  });

// AUTHENTICATION: "who are you?"
// Expects the header  Authorization: Bearer <token>
export const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'You must be logged in to do that.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { _id, username, iat, exp }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};
