import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, AtSign, Mail, Lock, Eye, EyeOff, Loader2, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SignupPage() {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Email and password are required.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signup({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase().replace(/^@/, ''),
        email: form.email.trim(),
        password: form.password,
      });
      showToast(data.message || 'Welcome to SocialPlanet!', 'reward', 4000);
      navigate('/');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">SP</div>
          <h1>Create Your Account</h1>
          <p>Join the community and start sharing your moments.</p>
          <span className="auth-bonus-pill">
            <Sparkles size={14} /> Get +50 Welcome Points on Signup
          </span>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="signup-name" className="form-label">
              Full Name
            </label>
            <div className="form-input-wrap">
              <span className="form-input-icon">
                <User size={17} />
              </span>
              <input
                id="signup-name"
                type="text"
                className="form-input"
                placeholder="Prince Jha"
                value={form.name}
                onChange={handleChange('name')}
                autoComplete="name"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="signup-username" className="form-label">
              Username <span style={{ fontWeight: 400, color: 'var(--text-subtle)' }}>(optional)</span>
            </label>
            <div className="form-input-wrap">
              <span className="form-input-icon">
                <AtSign size={17} />
              </span>
              <input
                id="signup-username"
                type="text"
                className="form-input"
                placeholder="jhaae31"
                value={form.username}
                onChange={handleChange('username')}
                pattern="[a-zA-Z0-9._]*"
                title="Only letters, numbers, dots, and underscores"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="signup-email" className="form-label">
              Email Address
            </label>
            <div className="form-input-wrap">
              <span className="form-input-icon">
                <Mail size={17} />
              </span>
              <input
                id="signup-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange('email')}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="signup-password" className="form-label">
              Password
            </label>
            <div className="form-input-wrap">
              <span className="form-input-icon">
                <Lock size={17} />
              </span>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange('password')}
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="form-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
            style={{ marginTop: 8, height: 46 }}
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Creating account...
              </>
            ) : (
              <>
                <UserPlus size={18} /> Sign Up
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </div>

        <Link to="/" className="auth-guest-link">
          ← Browse public social feed
        </Link>
      </div>
    </div>
  );
}
