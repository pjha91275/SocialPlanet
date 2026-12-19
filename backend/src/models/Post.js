const mongoose = require('mongoose');

/**
 * Embedded Like Subdocument — stores the liker's user reference AND username
 * directly inside the "posts" collection as required by the assignment.
 */
const likeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      default: '',
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/**
 * Embedded Comment Subdocument — stores the commenter's user reference, username,
 * display name, and comment text directly inside the "posts" collection.
 */
const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      default: '',
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Post Schema — stored in the "posts" MongoDB collection.
 * Note: Per project guidelines, ONLY two collections exist: "users" and "posts".
 * Both text and image are individually optional, but at least one must be provided.
 */
const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorUsername: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorAvatar: {
      type: String,
      default: '',
    },
    authorAvatarColor: {
      type: String,
      default: '#2563EB',
    },
    authorTier: {
      type: String,
      default: 'Bronze',
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      default: '',
      maxlength: [5000000, 'Image payload is too large (please use a smaller image or URL)'],
    },
    isPromoted: {
      type: Boolean,
      default: false,
      index: true,
    },
    category: {
      type: String,
      enum: ['general', 'promotion', 'achievement'],
      default: 'general',
    },
    likes: {
      type: [likeSchema],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    sharesCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'posts',
  }
);

// Validation: text OR image (or both) must be present — neither is individually mandatory
postSchema.pre('validate', function ensureTextOrImage(next) {
  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasImage = typeof this.image === 'string' && this.image.trim().length > 0;

  if (!hasText && !hasImage) {
    this.invalidate('text', 'Please enter some text or attach an image to create a post.');
  }
  next();
});

// Keep denormalized counts synced automatically
postSchema.pre('save', function syncCounts(next) {
  this.likesCount = Array.isArray(this.likes) ? this.likes.length : 0;
  this.commentsCount = Array.isArray(this.comments) ? this.comments.length : 0;
  next();
});

// Compound indexes for efficient pagination across feed filter tabs
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ commentsCount: -1, createdAt: -1 });
postSchema.index({ sharesCount: -1, createdAt: -1 });
postSchema.index({ isPromoted: -1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
