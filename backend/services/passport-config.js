import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';

export function configurePassport() {
  passport.serializeUser((user, done) => done(null, user._id));
  passport.deserializeUser(async (id, done) => {
    try { const user = await User.findById(id); done(null, user); } catch (e) { done(e); }
  });

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    // Build a robust callback URL with a safe production default
    let callbackURL;
    try {
      const base = process.env.PUBLIC_BASE_URL || 'https://api.trustfun.xyz';
      callbackURL = new URL('/api/auth/google/callback', base).toString();
      if (!process.env.PUBLIC_BASE_URL || !/^https:\/\/api\.trustfun\.xyz/.test(base)) {
        // Surface a warning to help catch misconfiguration in production
        console.warn(`⚠️ GOOGLE_OAUTH callback base not set or unexpected. Using: ${base}`);
      }
    } catch {
      callbackURL = 'https://api.trustfun.xyz/api/auth/google/callback';
      console.warn('⚠️ Failed to construct PUBLIC_BASE_URL, falling back to https://api.trustfun.xyz/api/auth/google/callback');
    }

    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL,
    }, async (_accessToken, _refreshToken, profile, done) => {
      try {
        // Use the same fun username scheme as Phantom
        const generateUniqueUsername = async () => {
          const prefixes = [
            "Rugged", "Degen", "Trustfun", "Wen", "Exit", "Dust", "Pump", "Bonding",
            "Diamond", "Paper", "Moon", "Alpha", "Based", "Anon", "Giga", "Crypto",
            "Solana", "Meme", "Rekt", "Bull", "Bear", "Fud", "Jeet", "Wagmi", "Ngmi",
            "Fomo", "Yolo", "HODL", "Lambo", "Wif", "Pepe", "Dog", "Cat", "Pop",
            "Swole", "Rich", "Broke", "Magic", "Hyper", "Super", "Ultra", "Mega"
          ];
          const nouns = [
            "Ape", "Whale", "Goblin", "Lord", "Farmer", "Victim", "Zombie", "Enjoyer",
            "Chad", "Virgin", "Trader", "Sniper", "Holder", "Maxi", "Bot", "Wizard",
            "Knight", "King", "Queen", "Prince", "Ninja", "Warrior", "Legend", "God",
            "Satoshi", "Degenerate", "Gambler", "Addict", "Investor", "Punk", "Ghost",
            "Shark", "Hands", "Brain", "Voyager", "Pilot", "Captain", "Master", "Sage"
          ];
          const normalize = (s) => String(s).replace(/[^a-zA-Z0-9]/g, '').slice(0, 30);
          let attempt = 0;
          while (attempt < 15) {
            const rand = Math.floor(Math.random() * 9999);
            const candidate = normalize(
              prefixes[Math.floor(Math.random() * prefixes.length)] +
              nouns[Math.floor(Math.random() * nouns.length)] +
              rand
            );
            if (candidate.length >= 3) {
              const existing = await User.findOne({ username: candidate });
              if (!existing) return candidate;
            }
            attempt += 1;
          }
          const fallback = normalize(`TrustfunUser${Date.now().toString().slice(-6)}`);
          return fallback.length >= 3 ? fallback : `Trustfun${Math.floor(Math.random() * 1000)}`;
        };

        const sanitized = await generateUniqueUsername();

        // Find by Google id or pending wallet first
        let user = await User.findOne({ $or: [{ googleId: profile.id }, { wallet: `pending_${profile.id}` }] });
        if (!user) {
          // Create or reuse by username if exists
          let byUsername = await User.findOne({ username: sanitized });
          if (byUsername) {
            user = byUsername;
            if (!user.wallet?.startsWith('pending_')) user.wallet = `pending_${profile.id}`;
            user.googleId = profile.id;
            user.oauthProvider = 'google';
            await user.save();
          } else {
            user = await User.create({ username: sanitized, wallet: `pending_${profile.id}`, googleId: profile.id, oauthProvider: 'google' });
          }
        }
        done(null, user);
      } catch (e) { done(e); }
    }));
  }
}

