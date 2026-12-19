import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, Sparkles, Loader2, X } from 'lucide-react';
import { postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Header from '../components/Header';
import { BottomNav, DesktopSidebar } from '../components/BottomNav';
import RightSidebar from '../components/RightSidebar';
import SearchBar from '../components/SearchBar';
import DailyRewardsCard from '../components/DailyRewardsCard';
import CreatePostCard from '../components/CreatePostCard';
import FeedTabs from '../components/FeedTabs';
import PostCard from '../components/PostCard';
import PostSkeleton from '../components/PostSkeleton';
import LikersModal from '../components/LikersModal';
import ImageLightbox from '../components/ImageLightbox';

const PAGE_SIZE = 6;

export default function SocialFeedPage() {
  const { user, isAuthenticated, updateUser, toggleFollow, setAuthModalOpen } = useAuth();
  const { showToast } = useToast();
  const composerRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasMore: false,
  });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [likersPost, setLikersPost] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);

  const fetchPosts = useCallback(
    async ({ page = 1, append = false, filter = activeTab, search = activeSearch } = {}) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const { data } = await postAPI.getPosts({
          page,
          limit: PAGE_SIZE,
          filter,
          search: search || undefined,
        });

        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setPagination(data.pagination);
      } catch (err) {
        setError(err.friendlyMessage || 'Could not load posts.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeTab, activeSearch]
  );

  useEffect(() => {
    fetchPosts({ page: 1, append: false, filter: activeTab, search: activeSearch });
  }, [activeTab, activeSearch, fetchPosts, isAuthenticated]);

  const scrollToComposer = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => composerRef.current?.focus(), 350);
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [
      newPost,
      ...prev.map((p) =>
        p.author === newPost.author ? { ...p, authorTier: newPost.authorTier } : p
      ),
    ]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
    setSidebarRefreshKey((k) => k + 1);
  };

  /**
   * Optimistic Like Toggle — updates UI instantly and reconciles with MongoDB response.
   */
  const handleToggleLike = async (postId) => {
    if (!user) return;
    const prevPosts = posts;

    // Optimistic local state update
    setPosts((curr) =>
      curr.map((p) => {
        if (p._id !== postId) return p;
        const alreadyLiked = p.isLikedByMe;
        const nextLikes = alreadyLiked
          ? (p.likes || []).filter((l) => l.username !== user.username)
          : [
              ...(p.likes || []),
              {
                user: user._id,
                username: user.username,
                name: user.name,
                avatar: user.avatar || '',
                createdAt: new Date().toISOString(),
              },
            ];
        return {
          ...p,
          isLikedByMe: !alreadyLiked,
          likes: nextLikes,
          likesCount: nextLikes.length,
        };
      })
    );

    try {
      const { data } = await postAPI.toggleLike(postId);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      if (data.user) updateUser(data.user);
      if (data.rewardEarned > 0) showToast(data.message, 'reward', 3800);
    } catch (err) {
      // Rollback on failure
      setPosts(prevPosts);
      showToast(err.friendlyMessage || 'Failed to update like.', 'error');
    }
  };

  const handleAddComment = async (postId, text) => {
    try {
      const { data } = await postAPI.addComment(postId, text);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      if (data.user) updateUser(data.user);
      if (data.rewardEarned > 0) {
        showToast(data.message, 'reward', 3800);
      } else {
        showToast('Comment posted!', 'success', 2000);
      }
      return true;
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to post comment.', 'error');
      return false;
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      const { data } = await postAPI.deleteComment(postId, commentId);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      showToast('Comment removed.', 'info', 2000);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to delete comment.', 'error');
    }
  };

  const handleUpdatePost = async (postId, payload) => {
    try {
      const { data } = await postAPI.updatePost(postId, payload);
      setPosts((curr) => curr.map((p) => (p._id === postId ? data.post : p)));
      showToast('Post updated.', 'success', 2200);
      return true;
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update post.', 'error');
      return false;
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await postAPI.deletePost(postId);
      setPosts((curr) => curr.filter((p) => p._id !== postId));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      setSidebarRefreshKey((k) => k + 1);
      showToast('Post deleted.', 'info', 2200);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to delete post.', 'error');
    }
  };

  const handleSharePost = async (post) => {
    const shareUrl = `${window.location.origin}/#post-${post._id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      showToast('Post link copied to clipboard!', 'success', 2200);
      const { data } = await postAPI.sharePost(post._id);
      setPosts((curr) =>
        curr.map((p) => (p._id === post._id ? { ...p, sharesCount: data.sharesCount } : p))
      );
    } catch {
      showToast('Link ready to share!', 'info', 2000);
    }
  };

  const handleFollowToggle = async (authorId) => {
    try {
      const data = await toggleFollow(authorId);
      showToast(data.message, 'info', 2200);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update follow status.', 'error');
    }
  };

  const handleHashtagClick = (tag) => {
    setSearchInput(tag);
    setActiveSearch(tag);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell">
      <Header />

      <div className="app-container">
        <DesktopSidebar onComposeClick={scrollToComposer} />

        <main className="main-column">
          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={(val) => setActiveSearch(val.trim())}
            onClear={() => {
              setSearchInput('');
              setActiveSearch('');
            }}
          />

          <DailyRewardsCard onPublishClick={scrollToComposer} />

          <CreatePostCard
            textareaRef={composerRef}
            onPostCreated={handlePostCreated}
          />

          <FeedTabs
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            isAuthenticated={isAuthenticated}
          />

          {activeSearch && (
            <div className="search-status-banner">
              <span>Showing results for &ldquo;{activeSearch}&rdquo; ({pagination.total})</span>
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveSearch('');
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'inherit', fontWeight: 700 }}
              >
                <X size={15} /> Clear
              </button>
            </div>
          )}

          {error && (
            <div className="empty-state" style={{ marginBottom: 16 }}>
              <h3>Unable to load feed</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchPosts({ page: 1, append: false })}
              >
                <RefreshCw size={15} /> Try Again
              </button>
            </div>
          )}

          {loading ? (
            <PostSkeleton count={3} />
          ) : posts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Sparkles size={26} />
              </div>
              <h3>No posts found</h3>
              <p>
                {activeSearch
                  ? 'Try searching for another keyword or username.'
                  : activeTab === 'my_posts'
                    ? "You haven't published any posts yet. Share your first update to earn +100 pts!"
                    : 'Be the first to share a post with the SocialPlanet community!'}
              </p>
              <button type="button" className="btn btn-primary" onClick={scrollToComposer}>
                <Plus size={17} /> Create First Post
              </button>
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
                  onFollowToggle={handleFollowToggle}
                  onOpenLikers={(p) => setLikersPost(p)}
                  onOpenImage={(img) => setLightboxSrc(img)}
                  onHashtagClick={handleHashtagClick}
                />
              ))}
            </div>
          )}

          {!loading && posts.length > 0 && (
            <div className="pagination-wrap">
              <span className="pagination-meta">
                Showing {posts.length} of {pagination.total} post{pagination.total === 1 ? '' : 's'}
              </span>
              {pagination.hasMore && (
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  disabled={loadingMore}
                  onClick={() =>
                    fetchPosts({
                      page: pagination.page + 1,
                      append: true,
                    })
                  }
                >
                  {loadingMore ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Loading more...
                    </>
                  ) : (
                    'Load More Posts'
                  )}
                </button>
              )}
            </div>
          )}
        </main>

        <RightSidebar refreshKey={sidebarRefreshKey} />
      </div>

      {/* Floating Action Button matching TaskPlanet's blue + button */}
      <button
        type="button"
        className="fab-btn"
        onClick={scrollToComposer}
        aria-label="Create new post"
        title="Create new post"
      >
        <Plus size={26} />
      </button>

      <BottomNav />

      <LikersModal post={likersPost} onClose={() => setLikersPost(null)} />
      <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc('')} />
    </div>
  );
}
