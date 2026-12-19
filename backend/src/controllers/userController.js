const User = require('../models/User');
const Post = require('../models/Post');

/**
 * @desc    Toggle follow/unfollow another user
 * @route   POST /api/users/:id/follow
 * @access  Private
 */
const toggleFollow = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentUser = req.user;

    if (currentUser._id.toString() === targetId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself.',
      });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isFollowing = currentUser.following.some(
      (id) => id.toString() === targetId
    );

    if (isFollowing) {
      currentUser.following = currentUser.following.filter(
        (id) => id.toString() !== targetId
      );
      targetUser.followers = targetUser.followers.filter(
        (id) => id.toString() !== currentUser._id.toString()
      );
    } else {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);
    }

    await Promise.all([currentUser.save(), targetUser.save()]);

    return res.status(200).json({
      success: true,
      isFollowing: !isFollowing,
      targetUserId: targetUser._id,
      followersCount: targetUser.followers.length,
      following: currentUser.following.map((id) => id.toString()),
      message: isFollowing
        ? `Unfollowed @${targetUser.username}`
        : `Following @${targetUser.username}`,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get top users leaderboard (from the "users" collection)
 * @route   GET /api/users/leaderboard
 * @access  Public
 */
const getLeaderboard = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);

    const users = await User.find({})
      .sort({ points: -1, createdAt: 1 })
      .limit(limit)
      .select('name username avatar avatarColor points tier followers following bio createdAt')
      .lean();

    // Aggregate post counts per user directly from the "posts" collection
    const userIds = users.map((u) => u._id);
    const postCountsAgg = await Post.aggregate([
      { $match: { author: { $in: userIds } } },
      { $group: { _id: '$author', postsCount: { $sum: 1 }, totalLikes: { $sum: '$likesCount' } } },
    ]);

    const statsMap = new Map(
      postCountsAgg.map((row) => [
        row._id.toString(),
        { postsCount: row.postsCount, totalLikes: row.totalLikes },
      ])
    );

    const leaderboard = users.map((u, idx) => {
      const stats = statsMap.get(u._id.toString()) || { postsCount: 0, totalLikes: 0 };
      return {
        rank: idx + 1,
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: u.avatar,
        avatarColor: u.avatarColor,
        points: u.points,
        tier: u.tier,
        bio: u.bio,
        followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
        postsCount: stats.postsCount,
        totalLikes: stats.totalLikes,
      };
    });

    // Overall community counters for sidebar widgets
    const [totalUsers, totalPosts] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      leaderboard,
      stats: { totalUsers, totalPosts },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a user's public profile by username
 * @route   GET /api/users/:username
 * @access  Public
 */
const getUserProfile = async (req, res, next) => {
  try {
    const username = String(req.params.username).trim().toLowerCase().replace(/^@/, '');
    const user = await User.findOne({ username }).select(
      'name username avatar avatarColor bio country points tier followers following createdAt'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const postsCount = await Post.countDocuments({ author: user._id });

    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        avatar: user.avatar,
        avatarColor: user.avatarColor,
        bio: user.bio,
        country: user.country,
        points: user.points,
        tier: user.tier,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        postsCount,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { toggleFollow, getLeaderboard, getUserProfile };
