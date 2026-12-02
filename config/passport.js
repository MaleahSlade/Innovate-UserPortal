import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';
import User from '../models/User.js';

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
      scope: ['user:email'],
    },
    // The verify callback: GitHub says who they are, we decide what that means
    async (accessToken, refreshToken, profile, done) => {
      try {
        const githubId = profile.id;
        // Private emails come back empty, so fall back to GitHub's noreply address
        const email = (
          profile.emails?.[0]?.value || `${profile.username}@users.noreply.github.com`
        ).toLowerCase();

        // 1. Returning GitHub user?
        let user = await User.findOne({ githubId });
        if (user) return done(null, user);

        // 2. Same email already registered locally? Link the accounts.
        user = await User.findOne({ email });
        if (user) {
          user.githubId = githubId;
          await user.save();
          return done(null, user);
        }

        // 3. Brand new user: create them (no password needed)
        let username = profile.username || `github_${githubId}`;
        if (await User.exists({ username })) username = `${username}_${githubId}`;
        user = await User.create({ username, email, githubId });
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

export default passport;
