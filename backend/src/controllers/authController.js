const User = require('../models/User');
const Post = require('../models/Post');
const generateToken = require('../utils/generateToken');

const AVATAR_PALETTE = [
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#059669',
  '#0891B2',
  '#4F46E5',
];

/**
 * Generates a clean default username from an email address if not provided.
 */
const buildUsernameFromEmail = (email) => {
  const base = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 18);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || 'user'}${suffix}`;
};

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/signup
 * @access  Public
 */
const signup = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    let finalUsername = username
      ? String(username).trim().toLowerCase().replace(/^@/, '')
      : buildUsernameFromEmail(normalizedEmail);

    if (username) {
      const existingUsername = await User.findOne({ username: finalUsername });
      if (existingUsername) {
        return res.status(409).json({
          success: false,
          message: 'This username is already taken. Please try another one.',
        });
      }
    } else {
      // Ensure generated username is unique
      while (await User.findOne({ username: finalUsername })) {
        finalUsername = buildUsernameFromEmail(normalizedEmail);
      }
    }

    const displayName =
      name && String(name).trim().length >= 2
        ? String(name).trim()
        : finalUsername;

    const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    const user = await User.create({
      name: displayName,
      username: finalUsername,
      email: normalizedEmail,
      password: String(password),
      avatarColor,
      points: 50, // Welcome bonus matching TaskPlanet
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created! You received +50 welcome points.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Authenticate user & return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    // Allow logging in with either email or username for convenience
    const query = normalizedEmail.includes('@')
      ? { email: normalizedEmail }
      : { username: normalizedEmail.replace(/^@/, '') };

    const user = await User.findOne(query).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    user.resetDailyRewardsIfNeeded();
    await user.save();

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get currently logged-in user profile & reward stats
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    await user.save(); // Persists daily reset if date rolled over
    const postsCount = await Post.countDocuments({ author: user._id });

    return res.status(200).json({
      success: true,
      user: {
        ...user.toSafeObject(),
        postsCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update current user's profile (name, bio, country, avatar)
 * @route   PATCH /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, bio, country, avatar } = req.body;
    const user = req.user;

    if (typeof name === 'string' && name.trim().length >= 2) {
      user.name = name.trim().slice(0, 60);
    }
    if (typeof bio === 'string') {
      user.bio = bio.trim().slice(0, 200);
    }
    if (typeof country === 'string') {
      user.country = country.trim().slice(0, 60);
    }
    if (typeof avatar === 'string') {
      user.avatar = avatar.trim();
    }

    await user.save();

    // Keep denormalized author fields in the "posts" collection up-to-date
    await Post.updateMany(
      { author: user._id },
      {
        $set: {
          authorName: user.name,
          authorAvatar: user.avatar,
          authorTier: user.tier,
        },
      }
    );

    const postsCount = await Post.countDocuments({ author: user._id });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        ...user.toSafeObject(),
        postsCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { signup, login, getMe, updateProfile };
