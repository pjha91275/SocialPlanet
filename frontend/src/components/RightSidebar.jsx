import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, TrendingUp } from 'lucide-react';
import { userAPI } from '../services/api';
import Avatar from './Avatar';

export default function RightSidebar({ refreshKey = 0 }) {
  const [topUsers, setTopUsers] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalPosts: 0 });

  useEffect(() => {
    let active = true;
    userAPI
      .getLeaderboard(5)
      .then(({ data }) => {
        if (!active) return;
        setTopUsers(data.leaderboard || []);
        setStats(data.stats || { totalUsers: 0, totalPosts: 0 });
      })
      .catch(() => {
        // Silently ignore widget fetch failure
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <aside className="right-sidebar">
      <div className="card widget-card">
        <div className="widget-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Trophy size={17} color="#f59e0b" />
            Top Active Users
          </span>
          <Link to="/leaderboard" className="widget-link">
            View All &gt;
          </Link>
        </div>

        {topUsers.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Sign up and share your first post to top the leaderboard!
          </p>
        ) : (
          topUsers.map((member) => (
            <div key={member._id} className="top-user-row">
              <div className={`top-user-rank rank-${member.rank}`}>
                {member.rank}
              </div>
              <Avatar
                src={member.avatar}
                name={member.name}
                username={member.username}
                color={member.avatarColor}
                size={34}
              />
              <div className="top-user-info">
                <div className="top-user-name">{member.name}</div>
                <div className="top-user-handle">@{member.username}</div>
              </div>
              <span className="top-user-pts">{member.points} ★</span>
            </div>
          ))
        )}
      </div>

      <div className="card widget-card">
        <div className="widget-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <TrendingUp size={17} color="var(--primary)" />
            Community Snapshot
          </span>
        </div>
        <div className="community-stat-grid">
          <div className="community-stat-box">
            <strong>{stats.totalUsers}</strong>
            <span>Members</span>
          </div>
          <div className="community-stat-box">
            <strong>{stats.totalPosts}</strong>
            <span>Total Posts</span>
          </div>
        </div>
      </div>

      <div className="card widget-card" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
          <Users size={15} color="var(--purple)" />
          About SocialPlanet
        </div>
        Built with React, Node.js, Express, and MongoDB using only two collections:
        <code> users </code> and <code> posts</code>. Pure CSS styling inspired by TaskPlanet.
      </div>
    </aside>
  );
}
