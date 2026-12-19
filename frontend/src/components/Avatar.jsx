import { getInitials, pickAvatarColor } from '../utils/formatters';

/**
 * TaskPlanet-style circular avatar with optional completion progress ring.
 */
export default function Avatar({
  src = '',
  name = '',
  username = '',
  color = '',
  size = 42,
  showRing = false,
  completion = 0,
}) {
  const bgColor = color || pickAvatarColor(username || name);
  const initials = getInitials(name, username);

  const circle = (
    <div
      className="avatar-circle"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        background: src
          ? 'var(--bg-subtle)'
          : `linear-gradient(135deg, ${bgColor} 0%, #5b3df5 100%)`,
      }}
    >
      {src ? (
        <img src={src} alt={name || username || 'User avatar'} loading="lazy" />
      ) : (
        initials
      )}
    </div>
  );

  if (!showRing) return circle;

  const pct = Math.max(0, Math.min(100, Math.round(completion)));
  return (
    <div
      className="avatar-ring-wrap"
      style={{
        background: `conic-gradient(#18b46b ${pct * 3.6}deg, #f59e0b ${pct * 3.6}deg 360deg)`,
      }}
    >
      {circle}
      <span className="avatar-ring-badge">{pct}%</span>
    </div>
  );
}
