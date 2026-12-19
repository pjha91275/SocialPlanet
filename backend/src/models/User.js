const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema — stored in the "users" MongoDB collection.
 * Note: Per project guidelines, ONLY two collections exist: "users" and "posts".
 * Followers, following, reward points, and daily reward tracking live inside the user document.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Display name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [
        /^[a-z0-9._]+$/,
        'Username can only contain lowercase letters, numbers, dots, and underscores',
      ],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password hash in queries by default
    },
    avatar: {
      type: String,
      default: '',
      maxlength: [1500000, 'Avatar data is too large'],
    },
    avatarColor: {
      type: String,
      default: '#2563EB',
    },
    bio: {
      type: String,
      default: '',
      maxlength: [200, 'Bio cannot exceed 200 characters'],
    },
    country: {
      type: String,
      default: '',
      maxlength: [60, 'Country cannot exceed 60 characters'],
    },
    // TaskPlanet-inspired reward metrics
    points: {
      type: Number,
      default: 50, // Starting bonus like TaskPlanet
      min: 0,
    },
    walletBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    tier: {
      type: String,
      enum: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'],
      default: 'Bronze',
    },
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // Embedded daily social reward progress (avoids extra collections)
    rewardStats: {
      lastResetDate: {
        type: String,
        default: () => new Date().toISOString().slice(0, 10),
      },
      postsToday: {
        type: Number,
        default: 0,
      },
      interactionsToday: {
        type: Number,
        default: 0,
      },
      rewardedPostIds: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Post',
        },
      ],
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

// Indexes for fast leaderboard & search lookups
userSchema.index({ points: -1, createdAt: 1 });
userSchema.index({ name: 'text', username: 'text' });

/**
 * Derive TaskPlanet tier badge from total points.
 */
userSchema.methods.syncTier = function syncTier() {
  if (this.points >= 2500) this.tier = 'Diamond';
  else if (this.points >= 1200) this.tier = 'Platinum';
  else if (this.points >= 500) this.tier = 'Gold';
  else if (this.points >= 150) this.tier = 'Silver';
  else this.tier = 'Bronze';
};

/**
 * Ensure daily reward counters reset when the calendar date changes.
 */
userSchema.methods.resetDailyRewardsIfNeeded = function resetDailyRewardsIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (!this.rewardStats || this.rewardStats.lastResetDate !== today) {
    this.rewardStats = {
      lastResetDate: today,
      postsToday: 0,
      interactionsToday: 0,
      rewardedPostIds: [],
    };
  }
};

/**
 * Hash password before saving when modified.
 */
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Compare candidate password with stored bcrypt hash.
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Return a safe public JSON representation (no password).
 */
userSchema.methods.toSafeObject = function toSafeObject() {
  this.resetDailyRewardsIfNeeded();
  const postsToday = this.rewardStats.postsToday || 0;
  const interactionsToday = this.rewardStats.interactionsToday || 0;
  const postRewardLeft = postsToday >= 1 ? 0 : 100;
  const interactionRewardLeft = Math.max(0, 15 - interactionsToday) * 5;

  return {
    id: this._id,
    _id: this._id,
    name: this.name,
    username: this.username,
    email: this.email,
    avatar: this.avatar,
    avatarColor: this.avatarColor,
    bio: this.bio,
    country: this.country,
    points: this.points,
    walletBalance: this.walletBalance,
    tier: this.tier,
    followersCount: Array.isArray(this.followers) ? this.followers.length : 0,
    followingCount: Array.isArray(this.following) ? this.following.length : 0,
    following: Array.isArray(this.following) ? this.following.map((id) => id.toString()) : [],
    dailyRewards: {
      postsToday,
      firstPostClaimed: postsToday >= 1,
      interactionsToday,
      interactionsGoal: 15,
      pointsLeftToday: postRewardLeft + interactionRewardLeft,
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
