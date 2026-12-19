import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut, User, Trophy, Globe, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { computeProfileCompletion } from '../utils/formatters';
import Avatar from './Avatar';

const PAGE_TITLES = {
  '/': 'SocialPlanet',
  '/leaderboard': 'Leader Board',
  '/profile': 'My Profile',
};

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const title = PAGE_TITLES[location.pathname] || 'Social';
  const completion = computeProfileCompletion(user);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <header className="top-header">
      <div className="top-header-inner">
        <Link to="/" className="header-left">
          <div className="brand-mark">SP</div>
          <span className="header-title">{title}</span>
        </Link>

        <div className="header-right">
          {isAuthenticated ? (
            <>
              <div className="stat-pill stat-pill-points" title="Your SocialPlanet reward points">
                <span>{user.points ?? 50}</span>
                <span className="stat-pill-star">★</span>
              </div>
              <div className="stat-pill stat-pill-wallet" title="Wallet balance">
                ₹{Number(user.walletBalance || 0).toFixed(2)}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <LogIn size={14} />
                Login
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                <UserPlus size={14} />
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Sun size={19} /> : <Moon size={18} />}
          </button>

          {isAuthenticated && (
            <div className="avatar-menu-wrapper" ref={menuRef}>
              <button
                type="button"
                className="avatar-menu-trigger"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open account menu"
              >
                <Avatar
                  src={user.avatar}
                  name={user.name}
                  username={user.username}
                  color={user.avatarColor}
                  size={34}
                  showRing
                  completion={completion}
                />
              </button>

              {menuOpen && (
                <div className="avatar-dropdown">
                  <div className="avatar-dropdown-header">
                    <div className="avatar-dropdown-name">{user.name}</div>
                    <div className="avatar-dropdown-handle">@{user.username}</div>
                  </div>
                  <button
                    type="button"
                    className="avatar-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/');
                    }}
                  >
                    <Globe size={16} /> Social Feed
                  </button>
                  <button
                    type="button"
                    className="avatar-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/leaderboard');
                    }}
                  >
                    <Trophy size={16} /> Leader Board
                  </button>
                  <button
                    type="button"
                    className="avatar-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                  >
                    <User size={16} /> My Profile
                  </button>
                  <button
                    type="button"
                    className="avatar-dropdown-item danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
