import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  AtSign,
  Mail,
  Globe,
  Copy,
  Edit3,
  LogOut,
  Check,
  Loader2,
} from 'lucide-react';
import { authAPI, postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { computeProfileCompletion } from '../utils/formatters';
import Header from '../components/Header';
import { BottomNav, DesktopSidebar } from '../components/BottomNav';
import RightSidebar from '../components/RightSidebar';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import LikersModal from '../components/LikersModal';
import ImageLightbox from '../components/ImageLightbox';

export default function ProfilePage() {
  const { user, isAuthenticated, updateUser, logout, toggleFollow } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', country: '' });

  const [likersPost, setLikersPost] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState('');

  const completion = computeProfileCompletion(user);

  const loadMyPosts = useCallback(async () => {
    if (!user?.username) return;
    setLoadingPosts(true);
    try {
      const { data } = await postAPI.getPosts({ username: user.username, limit: 30 });
      setPosts(data.posts || []);
    } catch {
      // ignore
    } finally {
      setLoadingPosts(false);
    }
  }, [user?.username]);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        bio: user.bio || '',
        country: user.country || '',
      });
      loadMyPosts();
    }
  }, [user, loadMyPosts]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      setEditing(false);
      showToast('Profile updated!', 'success');
      loadMyPosts();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(`@${user.username}`);
      showToast(`Copied @${user.username}`, 'success', 2000);
    } catch {
      showToast(`@${user.username}`, 'info', 2000);
    }
  };

  const handleToggleLike = async (postId) => {
    const { data } = await postAPI.toggleLike(postId);
    setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
  };

  const handleAddComment = async (postId, text) => {
    try {
      const { data } = await postAPI.addComment(postId, text);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      return true;
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to add comment.', 'error');
      return false;
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    const { data } = await postAPI.deleteComment(postId, commentId);
    setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
  };

  const handleUpdatePost = async (postId, payload) => {
    try {
      const { data } = await postAPI.updatePost(postId, payload);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      return true;
    } catch {
      return false;
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    await postAPI.deletePost(postId);
    setPosts((curr) => curr.filter((p) => p._id !== postId));
    showToast('Post deleted.', 'info');
  };

  const handleSharePost = async (post) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#post-${post._id}`);
      showToast('Post link copied!', 'success');
    } catch {
      // ignore
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="app-shell">
        <Header />
        <div className="app-container">
          <DesktopSidebar />
          <main className="main-column">
            <div className="empty-state">
              <h3>Sign in to view your profile</h3>
              <p>Track your reward points, followers, and published posts.</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <Link to="/login" className="btn btn-primary">
                  Log In
                </Link>
                <Link to="/signup" className="btn btn-outline-primary">
                  Sign Up
                </Link>
              </div>
            </div>
          </main>
          <RightSidebar />
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header />

      <div className="app-container">
        <DesktopSidebar />

        <main className="main-column">
          {/* Hero Profile Card */}
          <section className="card profile-hero-card">
            <Avatar
              src={user.avatar}
              name={user.name}
              username={user.username}
              color={user.avatarColor}
              size={84}
              showRing
              completion={completion}
            />

            <h1 className="profile-hero-name">{user.name}</h1>
            <div className="profile-hero-handle">@{user.username}</div>
            {user.bio && <p className="profile-hero-bio">{user.bio}</p>}

            <div className="profile-tier-row">
              <span className={`tier-chip tier-chip-${(user.tier || 'bronze').toLowerCase()}`}>
                {user.tier || 'Bronze'}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditing((prev) => !prev)}
              >
                <Edit3 size={14} /> {editing ? 'Close' : 'Edit Profile'}
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>

            <div className="profile-completion-bar">
              <div className="profile-completion-header">
                <span>Profile Completion</span>
                <span style={{ color: 'var(--green)' }}>{completion}%</span>
              </div>
              <div className="reward-progress-track">
                <div
                  className="reward-progress-fill"
                  style={{ width: `${completion}%`, background: 'var(--green-pill)' }}
                />
              </div>
            </div>

            <div className="profile-stats-grid">
              <div className="profile-stat-item">
                <strong>{user.points ?? 50}</strong>
                <span>Points</span>
              </div>
              <div className="profile-stat-item">
                <strong>{posts.length}</strong>
                <span>Posts</span>
              </div>
              <div className="profile-stat-item">
                <strong>{user.followersCount ?? 0}</strong>
                <span>Followers</span>
              </div>
              <div className="profile-stat-item">
                <strong>{user.followingCount ?? 0}</strong>
                <span>Following</span>
              </div>
            </div>

            {editing && (
              <form className="profile-edit-form" onSubmit={handleSaveProfile}>
                <div className="form-group">
                  <label htmlFor="profile-name" className="form-label">Display Name</label>
                  <input
                    id="profile-name"
                    className="form-input no-icon"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="profile-bio" className="form-label">Bio</label>
                  <input
                    id="profile-bio"
                    className="form-input no-icon"
                    placeholder="Tell the community about yourself..."
                    maxLength={200}
                    value={form.bio}
                    onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="profile-country" className="form-label">Country</label>
                  <input
                    id="profile-country"
                    className="form-input no-icon"
                    placeholder="India"
                    value={form.country}
                    onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
                  />
                </div>
                <div className="profile-edit-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    Save
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Details List (Matches TaskPlanet My Profile layout) */}
          <section className="card profile-info-list">
            <div className="profile-info-row">
              <div className="profile-info-icon"><User size={17} /></div>
              <div className="profile-info-text">
                <label>Name</label>
                <span>{user.name}</span>
              </div>
            </div>
            <div className="profile-info-row">
              <div className="profile-info-icon"><AtSign size={17} /></div>
              <div className="profile-info-text">
                <label>Username</label>
                <span>@{user.username}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopyUsername}
                title="Copy username"
              >
                <Copy size={14} />
              </button>
            </div>
            <div className="profile-info-row">
              <div className="profile-info-icon"><Mail size={17} /></div>
              <div className="profile-info-text">
                <label>Email</label>
                <span>{user.email}</span>
              </div>
            </div>
            <div className="profile-info-row">
              <div className="profile-info-icon"><Globe size={17} /></div>
              <div className="profile-info-text">
                <label>Country</label>
                <span>{user.country || 'Not set'}</span>
              </div>
            </div>
          </section>

          {/* User's Own Posts */}
          <h2 className="page-section-title">My Posts ({posts.length})</h2>
          {loadingPosts ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
              Loading your posts...
            </div>
          ) : posts.length === 0 ? (
            <div className="empty-state">
              <h3>No posts yet</h3>
              <p>Share your first post on the Social feed to earn +100 points!</p>
              <Link to="/" className="btn btn-primary btn-sm">
                Go to Social Feed
              </Link>
            </div>
          ) : (
            <div className="feed-list">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeleteComment={handleDeleteComment}
                  onDeletePost={handleDeletePost}
                  onUpdatePost={handleUpdatePost}
                  onSharePost={handleSharePost}
                  onFollowToggle={toggleFollow}
                  onOpenLikers={(p) => setLikersPost(p)}
                  onOpenImage={(img) => setLightboxSrc(img)}
                />
              ))}
            </div>
          )}
        </main>

        <RightSidebar />
      </div>

      <BottomNav />
      <LikersModal post={likersPost} onClose={() => setLikersPost(null)} />
      <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc('')} />
    </div>
  );
}
