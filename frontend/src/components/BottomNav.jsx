import { NavLink } from 'react-router-dom';
import { Globe, Trophy, User, LogIn, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

/**
 * Provides both:
 * 1) TaskPlanet-style blue fixed Bottom Navigation bar on mobile/tablet
 * 2) Clean sticky Left Sidebar Navigation on desktop
 */
export function BottomNav() {
  const { isAuthenticated } = useAuth();

  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <NavLink
        to="/"
        end
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <Globe size={21} />
        <span>Social</span>
      </NavLink>

      <NavLink
        to="/leaderboard"
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <Trophy size={21} />
        <span>Leader Board</span>
      </NavLink>

      <NavLink
        to={isAuthenticated ? '/profile' : '/login'}
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        {isAuthenticated ? <User size={21} /> : <LogIn size={21} />}
        <span>{isAuthenticated ? 'Profile' : 'Login'}</span>
      </NavLink>
    </nav>
  );
}

export function DesktopSidebar({ onComposeClick }) {
  const { user, isAuthenticated } = useAuth();

  return (
    <aside className="desktop-sidebar">
      <div className="card sidebar-nav-card">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
        >
          <Globe size={19} />
          <span>Social Feed</span>
        </NavLink>

        <NavLink
          to="/leaderboard"
          className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
        >
          <Trophy size={19} />
          <span>Leader Board</span>
        </NavLink>

        <NavLink
          to={isAuthenticated ? '/profile' : '/login'}
          className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
        >
          {isAuthenticated ? <User size={19} /> : <LogIn size={19} />}
          <span>{isAuthenticated ? 'My Profile' : 'Sign In'}</span>
        </NavLink>

        {onComposeClick && (
          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ marginTop: 10 }}
            onClick={onComposeClick}
          >
            <PlusCircle size={17} />
            Create Post
          </button>
        )}
      </div>

      {isAuthenticated && user && (
        <div className="card sidebar-user-card">
          <Avatar
            src={user.avatar}
            name={user.name}
            username={user.username}
            color={user.avatarColor}
            size={56}
          />
          <div className="sidebar-user-name">{user.name}</div>
          <div className="sidebar-user-handle">@{user.username}</div>
          <span className={`tier-chip tier-chip-${(user.tier || 'bronze').toLowerCase()}`}>
            {user.tier || 'Bronze'} Member
          </span>

          <div className="sidebar-mini-stats">
            <div className="sidebar-mini-stat">
              <strong>{user.points ?? 50}</strong>
              <span>Points</span>
            </div>
            <div className="sidebar-mini-stat">
              <strong>{user.followersCount ?? 0}</strong>
              <span>Followers</span>
            </div>
            <div className="sidebar-mini-stat">
              <strong>{user.followingCount ?? 0}</strong>
              <span>Following</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
