import { useState } from 'react';
import { Send, Trash2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/formatters';
import Avatar from './Avatar';

export default function CommentsSection({
  post,
  onAddComment,
  onDeleteComment,
}) {
  const { user, isAuthenticated, setAuthModalOpen } = useAuth();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const comments = Array.isArray(post.comments) ? post.comments : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    const ok = await onAddComment(post._id, trimmed);
    if (ok) setText('');
    setSubmitting(false);
  };

  return (
    <div className="comments-section">
      <form className="comment-form" onSubmit={handleSubmit}>
        <Avatar
          src={user?.avatar}
          name={user?.name || 'Guest'}
          username={user?.username || 'guest'}
          color={user?.avatarColor}
          size={32}
        />
        <input
          id={`comment-input-${post._id}`}
          name="commentText"
          type="text"
          aria-label="Write a comment"
          className="comment-input"
          placeholder={
            isAuthenticated ? 'Write a comment...' : 'Log in to add a comment...'
          }
          value={text}
          maxLength={500}
          onFocus={() => {
            if (!isAuthenticated) setAuthModalOpen(true);
          }}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className="comment-send-btn"
          disabled={!text.trim() || submitting}
          aria-label="Send comment"
        >
          {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        </button>
      </form>

      {comments.length === 0 ? (
        <div className="comments-empty">
          No comments yet. Be the first to share your thoughts!
        </div>
      ) : (
        <div className="comment-list">
          {comments.map((comment) => {
            const canDelete =
              isAuthenticated &&
              (comment.user === user._id || post.author === user._id);

            return (
              <div key={comment._id || `${comment.username}-${comment.createdAt}`} className="comment-item">
                <Avatar
                  src={comment.avatar}
                  name={comment.name || comment.username}
                  username={comment.username}
                  size={30}
                />
                <div className="comment-bubble">
                  <div className="comment-bubble-header">
                    <div className="comment-author-info">
                      <span className="comment-author-name">
                        {comment.name || comment.username}
                      </span>
                      <span className="comment-author-handle">@{comment.username}</span>
                      <span className="comment-time">
                        • {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        className="comment-delete-btn"
                        onClick={() => onDeleteComment(post._id, comment._id)}
                        title="Delete comment"
                        aria-label="Delete comment"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="comment-text">{comment.text}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
