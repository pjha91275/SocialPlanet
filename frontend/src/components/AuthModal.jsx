import { Link } from 'react-router-dom';
import { Sparkles, X, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen } = useAuth();
  if (!authModalOpen) return null;

  return (
    <div className="modal-overlay" onClick={() => setAuthModalOpen(false)}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sign in required"
      >
        <div className="modal-header">
          <h3>Join SocialPlanet</h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body" style={{ textAlign: 'center', padding: '24px 22px' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--gold-soft)',
              border: '1px solid var(--gold-border)',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
            }}
          >
            <Sparkles size={26} />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 6 }}>
            Sign in to interact &amp; earn points!
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 20 }}>
            Create posts, like, comment, follow creators, and unlock daily social rewards
            — starting with <strong>+50 welcome points</strong>.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link
              to="/login"
              className="btn btn-primary btn-block"
              onClick={() => setAuthModalOpen(false)}
            >
              <LogIn size={17} /> Log In
            </Link>
            <Link
              to="/signup"
              className="btn btn-outline-primary btn-block"
              onClick={() => setAuthModalOpen(false)}
            >
              <UserPlus size={17} /> Create Free Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
