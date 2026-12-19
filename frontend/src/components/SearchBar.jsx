import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function SearchBar({ value, onChange, onSubmit, onClear }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form className="social-search-row" onSubmit={handleSubmit}>
      <div className="search-input-wrap">
        <input
          id="social-search-input"
          name="search"
          type="text"
          className="search-input"
          placeholder="Search promotions, users, posts..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Search promotions, users, or posts"
        />
        {value && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={onClear}
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <button type="submit" className="search-circle-btn" aria-label="Search">
        <Search size={19} />
      </button>

      <button
        type="button"
        onClick={() => navigate(isAuthenticated ? '/profile' : '/login')}
        title={isAuthenticated ? 'View profile' : 'Sign in'}
        style={{ flexShrink: 0 }}
      >
        <Avatar
          src={user?.avatar}
          name={user?.name || 'Guest'}
          username={user?.username || 'guest'}
          color={user?.avatarColor || '#f97316'}
          size={42}
        />
      </button>
    </form>
  );
}
