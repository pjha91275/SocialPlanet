import { Heart, X } from 'lucide-react';
import { formatRelativeTime } from '../utils/formatters';
import Avatar from './Avatar';

/**
 * Displays every saved @username who liked a post (read straight from MongoDB posts.likes).
 */
export default function LikersModal({ post, onClose }) {
  if (!post) return null;
  const likes = Array.isArray(post.likes) ? post.likes : [];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Users who liked this post"
      >
        <div className="modal-header">
          <h3>
            <Heart size={18} fill="#e11d48" color="#e11d48" />
            Liked by ({likes.length})
          </h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body">
          {likes.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px 0' }}>
              No likes yet. Be the first to like this post!
            </p>
          ) : (
            likes.map((like, idx) => (
              <div key={`${like.username}-${idx}`} className="liker-row">
                <Avatar
                  src={like.avatar}
                  name={like.name || like.username}
                  username={like.username}
                  size={38}
                />
                <div className="liker-meta">
                  <div className="liker-name">{like.name || like.username}</div>
                  <div className="liker-handle">@{like.username}</div>
                </div>
                {like.createdAt && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>
                    {formatRelativeTime(like.createdAt)}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
