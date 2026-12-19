import { useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageSquare,
  Share2,
  MoreHorizontal,
  Rocket,
  Sparkles,
  Trash2,
  Pencil,
  Users,
  Link as LinkIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/formatters';
import Avatar from './Avatar';
import CommentsSection from './CommentsSection';

/**
 * Renders post text while highlighting #hashtags cleanly.
 */
function FormattedPostText({ text, onHashtagClick }) {
  if (!text) return null;
  const parts = text.split(/(#[a-zA-Z0-9_]+)/g);

  return (
    <div className="post-content-text">
      {parts.map((part, index) => {
        if (part.startsWith('#') && part.length > 1) {
          return (
            <span
              key={index}
              className="post-hashtag"
              onClick={() => onHashtagClick?.(part.slice(1))}
            >
              {part}
            </span>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </div>
  );
}

export default function PostCard({
  post,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
  onUpdatePost,
  onSharePost,
  onFollowToggle,
  onOpenLikers,
  onOpenImage,
  onHashtagClick,
}) {
  const { user, isAuthenticated, isFollowing, setAuthModalOpen } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const menuRef = useRef(null);

  const isOwner =
    isAuthenticated &&
    user &&
    (post.isOwner || post.author === user._id || post.author === user.id);

  const followingAuthor = isFollowing(post.author);
  const interactionsToday = user?.dailyRewards?.interactionsToday ?? 0;
  const interactionsGoal = user?.dailyRewards?.interactionsGoal ?? 15;

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSaveEdit = async () => {
    if (!editText.trim() && !post.image) return;
    setSavingEdit(true);
    const ok = await onUpdatePost(post._id, { text: editText.trim() });
    setSavingEdit(false);
    if (ok) setEditing(false);
  };

  // Build concise "Liked by @user and X others" summary
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const likesSummary =
    likes.length === 1
      ? `@${likes[0].username}`
      : likes.length === 2
        ? `@${likes[0].username} and @${likes[1].username}`
        : likes.length > 2
          ? `@${likes[0].username}, @${likes[1].username} and ${likes.length - 2} other${likes.length - 2 > 1 ? 's' : ''}`
          : '';

  return (
    <article className="card post-card" id={`post-${post._id}`}>
      {post.isPromoted && (
        <div className="post-boosted-badge">
          <Rocket size={13} color="var(--purple)" />
          <span>Boosted</span>
        </div>
      )}

      {/* Author Row */}
      <div className="post-header">
        <Avatar
          src={post.authorAvatar}
          name={post.authorName}
          username={post.authorUsername}
          color={post.authorAvatarColor}
          size={44}
        />

        <div className="post-author-meta">
          <div className="post-author-name-row">
            <span className="post-author-name">{post.authorName}</span>
            {post.authorTier && post.authorTier !== 'Bronze' && (
              <span className={`tier-chip tier-chip-${post.authorTier.toLowerCase()}`}>
                {post.authorTier}
              </span>
            )}
          </div>
          <div className="post-author-handle">@{post.authorUsername}</div>
          <div className="post-timestamp">{formatRelativeTime(post.createdAt)}</div>
        </div>

        <div className="post-header-actions" ref={menuRef}>
          {!isOwner && (
            <button
              type="button"
              className={`follow-pill-btn ${followingAuthor ? 'following' : ''}`}
              onClick={() => {
                if (!isAuthenticated) return setAuthModalOpen(true);
                return onFollowToggle(post.author);
              }}
            >
              {followingAuthor ? 'Following' : 'Follow'}
            </button>
          )}

          <button
            type="button"
            className="post-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Post options"
          >
            <MoreHorizontal size={19} />
          </button>

          {menuOpen && (
            <div className="post-dropdown-menu">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLikers(post);
                }}
              >
                <Users size={15} /> View Liked By ({likes.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSharePost(post);
                }}
              >
                <LinkIcon size={15} /> Copy Post Link
              </button>
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditText(post.text || '');
                      setEditing(true);
                    }}
                  >
                    <Pencil size={15} /> Edit Post
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      setMenuOpen(false);
                      onDeletePost(post._id);
                    }}
                  >
                    <Trash2 size={15} /> Delete Post
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Text Content (or Inline Editor) */}
      {editing ? (
        <div className="post-edit-box">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            maxLength={2000}
            placeholder="Update your post text..."
          />
          <div className="post-edit-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={savingEdit || (!editText.trim() && !post.image)}
              onClick={handleSaveEdit}
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      ) : (
        <FormattedPostText text={post.text} onHashtagClick={onHashtagClick} />
      )}

      {/* Post Image */}
      {post.image && (
        <div
          className="post-image-wrap"
          onClick={() => onOpenImage(post.image)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenImage(post.image)}
        >
          <img src={post.image} alt={post.text?.slice(0, 60) || 'Post media'} loading="lazy" />
        </div>
      )}

      {/* Purple Reward Strip (TaskPlanet Signature Detail) */}
      <div className="post-reward-strip">
        <div className="post-reward-strip-left">
          <Sparkles size={14} />
          <span>Like + Comment to earn +5 Pts</span>
        </div>
        <span>
          {interactionsToday}/{interactionsGoal}
        </span>
      </div>

      {/* Saved Likers Preview (Clicking opens full @username modal) */}
      {likesSummary && (
        <button
          type="button"
          className="post-likers-preview"
          onClick={() => onOpenLikers(post)}
        >
          <Heart size={12} fill="#e11d48" color="#e11d48" />
          <span>
            Liked by <strong>{likesSummary}</strong>
          </span>
        </button>
      )}

      {/* Action Bar: Like +5, Comment +5, Share */}
      <div className="post-actions-bar">
        <button
          type="button"
          className={`post-action-btn ${post.isLikedByMe ? 'liked' : ''}`}
          onClick={() => {
            if (!isAuthenticated) return setAuthModalOpen(true);
            return onToggleLike(post._id);
          }}
        >
          <Heart
            size={19}
            fill={post.isLikedByMe ? '#e11d48' : 'none'}
            color={post.isLikedByMe ? '#e11d48' : 'currentColor'}
          />
          <span>{post.likesCount ?? likes.length}</span>
          <span className="bonus-chip bonus-chip-pink">+5</span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${showComments ? 'active-comment' : ''}`}
          onClick={() => setShowComments((prev) => !prev)}
        >
          <MessageSquare size={18} />
          <span>{post.commentsCount ?? (post.comments?.length || 0)}</span>
          <span className="bonus-chip bonus-chip-purple">+5</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={() => onSharePost(post)}
        >
          <Share2 size={18} />
          <span>{post.sharesCount ?? 0}</span>
        </button>
      </div>

      {/* Expandable Comments Section */}
      {showComments && (
        <CommentsSection
          post={post}
          onAddComment={onAddComment}
          onDeleteComment={onDeleteComment}
        />
      )}
    </article>
  );
}
