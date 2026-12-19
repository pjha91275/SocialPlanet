import { useEffect, useState } from 'react';
import { Trophy, Crown, RefreshCw } from 'lucide-react';
import { userAPI } from '../services/api';
import Header from '../components/Header';
import { BottomNav, DesktopSidebar } from '../components/BottomNav';
import RightSidebar from '../components/RightSidebar';
import Avatar from '../components/Avatar';
import PostSkeleton from '../components/PostSkeleton';

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await userAPI.getLeaderboard(25);
      setLeaders(data.leaderboard || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const topThree = leaders.slice(0, 3);
  const podiumOrder =
    topThree.length === 3 ? [topThree[1], topThree[0], topThree[2]] : topThree;
  const rest = leaders.slice(3);

  return (
    <div className="app-shell">
      <Header />

      <div className="app-container">
        <DesktopSidebar />

        <main className="main-column">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h1 className="page-section-title" style={{ marginBottom: 0 }}>
              <Trophy size={22} color="#f59e0b" />
              Community Leaderboard
            </h1>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadLeaderboard}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {loading ? (
            <PostSkeleton count={2} />
          ) : error ? (
            <div className="empty-state">
              <h3>Could not load rankings</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={loadLeaderboard}>
                Retry
              </button>
            </div>
          ) : leaders.length === 0 ? (
            <div className="empty-state">
              <h3>No rankings yet</h3>
              <p>Sign up and publish posts to climb to #1!</p>
            </div>
          ) : (
            <>
              <div className="podium-grid">
                {podiumOrder.map((member) => (
                  <div
                    key={member._id}
                    className={`podium-card podium-${member.rank}`}
                  >
                    {member.rank === 1 && <Crown size={20} color="#f59e0b" fill="#facc15" />}
                    <span className="podium-rank-badge">{member.rank}</span>
                    <Avatar
                      src={member.avatar}
                      name={member.name}
                      username={member.username}
                      color={member.avatarColor}
                      size={member.rank === 1 ? 64 : 52}
                    />
                    <div className="podium-name">{member.name}</div>
                    <span className={`tier-chip tier-chip-${(member.tier || 'bronze').toLowerCase()}`}>
                      {member.tier}
                    </span>
                    <div className="podium-pts">{member.points} ★</div>
                    <div className="podium-prize">
                      {member.postsCount} {member.postsCount === 1 ? 'post' : 'posts'} • {member.totalLikes} {member.totalLikes === 1 ? 'like' : 'likes'}
                    </div>
                  </div>
                ))}
              </div>

              {rest.length > 0 && (
                <div className="card lb-table-card">
                  {rest.map((member) => (
                    <div key={member._id} className="lb-row">
                      <div className="lb-rank">{member.rank}</div>
                      <Avatar
                        src={member.avatar}
                        name={member.name}
                        username={member.username}
                        color={member.avatarColor}
                        size={40}
                      />
                      <div className="lb-user">
                        <div className="lb-user-name">
                          <span>{member.name}</span>
                          <span className={`tier-chip tier-chip-${(member.tier || 'bronze').toLowerCase()}`}>
                            {member.tier}
                          </span>
                        </div>
                        <div className="lb-user-sub">
                          @{member.username} • {member.postsCount} {member.postsCount === 1 ? 'post' : 'posts'} • {member.followersCount} {member.followersCount === 1 ? 'follower' : 'followers'}
                        </div>
                      </div>
                      <div className="lb-score">{member.points} ★</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>

        <RightSidebar />
      </div>

      <BottomNav />
    </div>
  );
}
