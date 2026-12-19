import { useRef, useState } from 'react';
import {
  Camera,
  Smile,
  Link2,
  Megaphone,
  Send,
  Star,
  X,
  Loader2,
} from 'lucide-react';
import { postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { compressImageToDataURL, isValidImageUrl } from '../utils/imageUtils';

const QUICK_EMOJIS = ['🎉', '🔥', '🚀', '💯', '👏', '❤️', '😍', '🏆', '💪', '✨', '😂', '🙌'];

/**
 * Create Post Composer — faithfully mirrors TaskPlanet's Social Create Post card.
 * Supports text only, image only (file upload OR URL), OR both!
 */
export default function CreatePostCard({ textareaRef, onPostCreated }) {
  const { isAuthenticated, updateUser, setAuthModalOpen } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showUrlBar, setShowUrlBar] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [isPromoted, setIsPromoted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = Boolean(text.trim() || image.trim()) && !submitting && !processingImage;

  const requireLogin = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessingImage(true);

    try {
      const compressed = await compressImageToDataURL(file);
      setImage(compressed);
      setShowUrlBar(false);
      setImageUrlInput('');
    } catch (err) {
      setError(err.message || 'Could not load image.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleApplyImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) {
      setShowUrlBar(false);
      return;
    }
    if (!isValidImageUrl(trimmed)) {
      setError('Please enter a valid http(s) image URL.');
      return;
    }
    setError('');
    setImage(trimmed);
    setShowUrlBar(false);
  };

  const handleAddEmoji = (emoji) => {
    setText((prev) => `${prev}${emoji}`);
    setShowEmojis(false);
    textareaRef?.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;

    const cleanText = text.trim();
    const cleanImage = image.trim();
    if (!cleanText && !cleanImage) {
      setError('Please enter some text or attach an image.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const { data } = await postAPI.createPost({
        text: cleanText,
        image: cleanImage,
        isPromoted,
      });

      setText('');
      setImage('');
      setImageUrlInput('');
      setShowUrlBar(false);
      setIsPromoted(false);

      if (data.user) updateUser(data.user);
      onPostCreated?.(data.post);

      if (data.rewardEarned > 0) {
        showToast(data.message, 'reward', 4000);
      } else {
        showToast('Post published successfully!', 'success');
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to publish post.');
      showToast(err.friendlyMessage || 'Failed to publish post.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card create-post-card" onSubmit={handleSubmit}>
      <div className="create-post-header">
        <h2 className="create-post-title">Create Post</h2>

        <div className="mode-toggle-pills" role="group" aria-label="Post type">
          <button
            type="button"
            className={`mode-pill-btn ${!isPromoted ? 'active' : ''}`}
            onClick={() => setIsPromoted(false)}
          >
            All Posts
          </button>
          <button
            type="button"
            className={`mode-pill-btn ${isPromoted ? 'active' : ''}`}
            onClick={() => setIsPromoted(true)}
          >
            Promotions
          </button>
        </div>
      </div>

      <div className="create-tip-banner">
        <Star size={15} fill="#f59e0b" color="#f59e0b" />
        <span>First post of the day gets +100 Points! Post text, image, or both.</span>
      </div>

      <textarea
        id="create-post-textarea"
        name="postText"
        ref={textareaRef}
        className="create-post-textarea"
        aria-label="Write your post"
        placeholder="What's on your mind?"
        value={text}
        maxLength={2000}
        onFocus={() => {
          if (!isAuthenticated) {
            textareaRef?.current?.blur();
            setAuthModalOpen(true);
          }
        }}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError('');
        }}
      />

      {showUrlBar && (
        <div className="image-url-bar">
          <Link2 size={16} color="var(--primary)" />
          <input
            id="create-post-image-url"
            name="imageUrl"
            type="url"
            aria-label="Image URL"
            placeholder="Paste image URL (https://...)"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyImageUrl();
              }
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleApplyImageUrl}
          >
            Add
          </button>
        </div>
      )}

      {processingImage && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', fontSize: '0.84rem', color: 'var(--primary)' }}>
          <Loader2 size={16} className="animate-spin" />
          Optimizing image...
        </div>
      )}

      {image && (
        <div className="image-preview-wrap">
          <img src={image} alt="Selected upload preview" />
          <button
            type="button"
            className="image-preview-remove"
            onClick={() => setImage('')}
            aria-label="Remove image"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {showEmojis && (
        <div className="emoji-picker-popover">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="emoji-btn"
              onClick={() => handleAddEmoji(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {error && <div className="create-error-text">{error}</div>}

      <div className="create-post-divider" />

      <div className="create-post-toolbar">
        <div className="create-tool-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="tool-icon-btn"
            onClick={() => requireLogin() && fileInputRef.current?.click()}
            title="Upload image"
          >
            <Camera size={19} />
            <span>Photo</span>
          </button>

          <button
            type="button"
            className="tool-icon-btn"
            onClick={() => requireLogin() && setShowUrlBar((prev) => !prev)}
            title="Add image URL"
          >
            <Link2 size={18} />
          </button>

          <button
            type="button"
            className="tool-icon-btn"
            onClick={() => setShowEmojis((prev) => !prev)}
            title="Insert emoji"
          >
            <Smile size={19} />
          </button>

          <button
            type="button"
            className={`tool-icon-btn ${isPromoted ? 'promote-active' : ''}`}
            onClick={() => setIsPromoted((prev) => !prev)}
            title="Boost as promotion"
          >
            <Megaphone size={17} />
            <span>Promote</span>
          </button>
        </div>

        <button type="submit" className="post-submit-btn" disabled={!canSubmit}>
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
          <span>{submitting ? 'Posting...' : 'Post'}</span>
        </button>
      </div>
    </form>
  );
}
