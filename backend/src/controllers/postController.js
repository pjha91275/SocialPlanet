const Post = require('../models/Post');
const User = require('../models/User');

/**
 * Escape special regex characters to safely support user search queries.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Format a post document for the API response, adding `isLikedByMe` when logged in.
 */
const serializePost = (postDoc, currentUserId) => {
  const post = postDoc.toObject ? postDoc.toObject() : postDoc;
  const uid = currentUserId ? currentUserId.toString() : null;
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];

  return {
    ...post,
    likesCount: likes.length,
    commentsCount: comments.length,
    isLikedByMe: uid ? likes.some((l) => l.user && l.user.toString() === uid) : false,
    isOwner: uid ? post.author && post.author.toString() === uid : false,
  };
};

/**
 * Helper: Award +5 pts when a user has BOTH liked AND commented on a post today
 * (capped at 15 rewarded posts per day, matching TaskPlanet UI).
 */
const maybeAwardComboReward = async (user, post) => {
  if (!user) return 0;
  user.resetDailyRewardsIfNeeded();

  const postIdStr = post._id.toString();
  const uid = user._id.toString();

  // Do not reward interacting with your own post or already rewarded post
  if (post.author.toString() === uid) return 0;
  if (user.rewardStats.interactionsToday >= 15) return 0;
  if (user.rewardStats.rewardedPostIds.some((id) => id.toString() === postIdStr)) {
    return 0;
  }

  const hasLiked = post.likes.some((l) => l.user.toString() === uid);
  const hasCommented = post.comments.some((c) => c.user.toString() === uid);

  if (hasLiked && hasCommented) {
    const prevTier = user.tier;
    user.points += 5;
    user.rewardStats.interactionsToday += 1;
    user.rewardStats.rewardedPostIds.push(post._id);
    user.syncTier();
    await user.save();
    if (user.tier !== prevTier) {
      await Post.updateMany({ author: user._id }, { $set: { authorTier: user.tier } });
    }
    return 5;
  }

  return 0;
};

/**
 * @desc    Fetch public social feed with pagination, filtering & search
 * @route   GET /api/posts
 * @access  Public (enhanced with isLikedByMe when authenticated)
 * @query   page, limit, filter (all|for_you|most_liked|most_commented|most_shared|promotions|my_posts), search, username
 */
const getPosts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 8, 1), 30);
    const skip = (page - 1) * limit;
    const filter = String(req.query.filter || 'all').toLowerCase();
    const search = String(req.query.search || '').trim();
    const usernameFilter = String(req.query.username || '').trim().toLowerCase().replace(/^@/, '');

    const query = {};
    let sort = { createdAt: -1 };

    // Filter tabs matching TaskPlanet Social Page
    switch (filter) {
      case 'most_liked':
        sort = { likesCount: -1, createdAt: -1 };
        break;
      case 'most_commented':
        sort = { commentsCount: -1, createdAt: -1 };
        break;
      case 'most_shared':
        sort = { sharesCount: -1, createdAt: -1 };
        break;
      case 'promotions':
        query.isPromoted = true;
        sort = { createdAt: -1 };
        break;
      case 'my_posts':
        if (!req.user) {
          return res.status(200).json({
            success: true,
            posts: [],
            pagination: {
              page,
              limit,
              total: 0,
              totalPages: 0,
              hasMore: false,
            },
          });
        }
        query.author = req.user._id;
        break;
      case 'for_you':
        // Prioritize followed users or boosted/popular posts
        if (req.user && req.user.following && req.user.following.length > 0) {
          query.$or = [
            { author: { $in: [...req.user.following, req.user._id] } },
            { isPromoted: true },
          ];
        }
        sort = { isPromoted: -1, likesCount: -1, createdAt: -1 };
        break;
      default:
        // "all" — newest first (with boosted posts naturally mixed in)
        sort = { createdAt: -1 };
        break;
    }

    // Filter by specific author username (e.g. Profile page)
    if (usernameFilter) {
      query.authorUsername = usernameFilter;
    }

    // Search by text, username, or author name
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const searchConditions = [
        { text: regex },
        { authorUsername: regex },
        { authorName: regex },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchConditions }];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    const [posts, total] = await Promise.all([
      Post.find(query).sort(sort).skip(skip).limit(limit).lean(),
      Post.countDocuments(query),
    ]);

    const currentUserId = req.user ? req.user._id : null;
    const serializedPosts = posts.map((post) => serializePost(post, currentUserId));

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      posts: serializedPosts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Fetch single post by ID
 * @route   GET /api/posts/:id
 * @access  Public
 */
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    return res.status(200).json({
      success: true,
      post: serializePost(post, req.user ? req.user._id : null),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Create a new post (text, image, or both)
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res, next) => {
  try {
    const user = req.user;
    const rawText = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const rawImage = typeof req.body.image === 'string' ? req.body.image.trim() : '';
    const isPromoted = Boolean(req.body.isPromoted);
    const category = isPromoted
      ? 'promotion'
      : req.body.category === 'achievement'
        ? 'achievement'
        : 'general';

    // Validate that at least one of text or image is provided
    if (!rawText && !rawImage) {
      return res.status(400).json({
        success: false,
        message: 'Please write something or attach an image to publish a post.',
      });
    }

    // Validate image format (URL or base64 data URI)
    if (
      rawImage &&
      !rawImage.startsWith('https://') &&
      !rawImage.startsWith('http://') &&
      !rawImage.startsWith('data:image/')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Image must be a valid http(s) URL or uploaded image file.',
      });
    }

    const post = await Post.create({
      author: user._id,
      authorUsername: user.username,
      authorName: user.name,
      authorAvatar: user.avatar || '',
      authorAvatarColor: user.avatarColor || '#2563EB',
      authorTier: user.tier || 'Bronze',
      text: rawText,
      image: rawImage,
      isPromoted,
      category,
    });

    // TaskPlanet-inspired Daily Social Reward: +100 pts for 1st post of the day!
    user.resetDailyRewardsIfNeeded();
    let rewardEarned = 0;
    if (user.rewardStats.postsToday === 0) {
      user.points += 100;
      rewardEarned = 100;
    }
    const prevTier = user.tier;
    user.rewardStats.postsToday += 1;
    user.syncTier();
    await user.save();

    // Keep authorTier consistent on older posts when user levels up
    if (user.tier !== prevTier) {
      await Post.updateMany({ author: user._id }, { $set: { authorTier: user.tier } });
      post.authorTier = user.tier;
    }

    return res.status(201).json({
      success: true,
      message:
        rewardEarned > 0
          ? `Post published! You earned +${rewardEarned} bonus points.`
          : 'Post published successfully!',
      rewardEarned,
      post: serializePost(post, user._id),
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update own post text/promotion status
 * @route   PATCH /api/posts/:id
 * @access  Private (owner only)
 */
const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own posts.',
      });
    }

    if (typeof req.body.text === 'string') {
      post.text = req.body.text.trim();
    }
    if (typeof req.body.image === 'string') {
      post.image = req.body.image.trim();
    }
    if (typeof req.body.isPromoted === 'boolean') {
      post.isPromoted = req.body.isPromoted;
      post.category = req.body.isPromoted ? 'promotion' : 'general';
    }

    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Post updated successfully.',
      post: serializePost(post, req.user._id),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete own post
 * @route   DELETE /api/posts/:id
 * @access  Private (owner only)
 */
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own posts.',
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Post deleted.',
      postId: req.params.id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Toggle like/unlike on a post (saves liker's username inside "posts")
 * @route   POST /api/posts/:id/like
 * @access  Private
 */
const toggleLike = async (req, res, next) => {
  try {
    const user = req.user;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const existingIndex = post.likes.findIndex(
      (like) => like.user.toString() === user._id.toString()
    );

    let liked = false;
    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
      liked = false;
    } else {
      post.likes.push({
        user: user._id,
        username: user.username,
        name: user.name,
        avatar: user.avatar || '',
        createdAt: new Date(),
      });
      liked = true;
    }

    await post.save();

    const rewardEarned = liked ? await maybeAwardComboReward(user, post) : 0;

    return res.status(200).json({
      success: true,
      liked,
      rewardEarned,
      message:
        rewardEarned > 0
          ? `Like + Comment combo complete! +${rewardEarned} bonus points.`
          : liked
            ? 'Post liked.'
            : 'Like removed.',
      post: serializePost(post, user._id),
      user: rewardEarned > 0 ? user.toSafeObject() : undefined,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Add a comment to a post (saves commenter's username inside "posts")
 * @route   POST /api/posts/:id/comments
 * @access  Private
 */
const addComment = async (req, res, next) => {
  try {
    const user = req.user;
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty.',
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 500 characters.',
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    post.comments.push({
      user: user._id,
      username: user.username,
      name: user.name,
      avatar: user.avatar || '',
      text,
      createdAt: new Date(),
    });

    await post.save();

    const rewardEarned = await maybeAwardComboReward(user, post);
    const addedComment = post.comments[post.comments.length - 1];

    return res.status(201).json({
      success: true,
      rewardEarned,
      message:
        rewardEarned > 0
          ? `Comment added! +${rewardEarned} bonus points earned.`
          : 'Comment added.',
      comment: addedComment,
      post: serializePost(post, user._id),
      user: rewardEarned > 0 ? user.toSafeObject() : undefined,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete own comment from a post
 * @route   DELETE /api/posts/:id/comments/:commentId
 * @access  Private (comment owner or post owner)
 */
const deleteComment = async (req, res, next) => {
  try {
    const { id, commentId } = req.params;
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.',
      });
    }

    const uid = req.user._id.toString();
    if (comment.user.toString() !== uid && post.author.toString() !== uid) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this comment.',
      });
    }

    comment.deleteOne();
    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Comment deleted.',
      post: serializePost(post, req.user._id),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Increment share count for a post
 * @route   POST /api/posts/:id/share
 * @access  Public
 */
const incrementShare = async (req, res, next) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { sharesCount: 1 } },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    return res.status(200).json({
      success: true,
      sharesCount: post.sharesCount,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
  incrementShare,
};
