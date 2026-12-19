/**
 * Format an ISO timestamp into relative human-readable text
 * (e.g., "Just now", "13 minutes ago", "23 hours ago", "3 days ago").
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const now = Date.now();
  const date = new Date(dateInput).getTime();
  const diffSec = Math.max(0, Math.floor((now - date) / 1000));

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec} seconds ago`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return '1 minute ago';
  if (diffMin < 60) return `${diffMin} minutes ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr === 1) return '1 hour ago';
  if (diffHr < 24) return `${diffHr} hours ago`;

  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;

  return new Date(dateInput).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Generate 1–2 uppercase initials from a display name or username.
 */
export function getInitials(name = '', username = '') {
  const source = (name || username || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

/**
 * Deterministic fallback color from a string when avatarColor isn't supplied.
 */
export function pickAvatarColor(seed = '') {
  const palette = [
    '#2563EB',
    '#7C3AED',
    '#DB2777',
    '#EA580C',
    '#059669',
    '#0891B2',
    '#4F46E5',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

/**
 * Compute TaskPlanet-style profile completion percentage.
 */
export function computeProfileCompletion(user) {
  if (!user) return 0;
  let score = 20; // registered + email
  if (user.name && user.name.length >= 2) score += 20;
  if (user.bio && user.bio.trim().length > 0) score += 20;
  if (user.country && user.country.trim().length > 0) score += 20;
  if (user.avatar && user.avatar.trim().length > 0) score += 20;
  return Math.min(100, score);
}

/**
 * Format large numbers compactly (e.g., 1250 -> "1.2K").
 */
export function formatCount(num = 0) {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}
