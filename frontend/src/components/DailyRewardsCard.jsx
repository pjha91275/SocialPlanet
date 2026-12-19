import { Sparkles, PenSquare, Heart, ChevronRight, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Signature TaskPlanet "Daily Social Rewards" card — driven live by the
 * user's embedded `rewardStats` stored inside the "users" MongoDB collection.
 */
export default function DailyRewardsCard({ onPublishClick }) {
  const { user } = useAuth();

  const rewards = user?.dailyRewards || {
    firstPostClaimed: false,
    interactionsToday: 0,
    interactionsGoal: 15,
    pointsLeftToday: 175,
  };

  const progressPct = Math.min(
    100,
    Math.round((rewards.interactionsToday / (rewards.interactionsGoal || 15)) * 100)
  );

  return (
    <section className="rewards-card" aria-label="Daily Social Rewards">
      <div className="rewards-header">
        <div className="rewards-sparkle-icon">
          <Sparkles size={21} />
        </div>
        <div className="rewards-header-text">
          <h2>Daily Social Rewards</h2>
          <p>Complete tasks to earn bonus points</p>
        </div>
        <div className="rewards-left-pill">+{rewards.pointsLeftToday} Pts Left</div>
      </div>

      <div className="rewards-body">
        <button
          type="button"
          className="reward-task-row reward-task-yellow"
          onClick={onPublishClick}
        >
          <div
            className={`reward-icon-circle ${
              rewards.firstPostClaimed ? 'reward-icon-green' : 'reward-icon-orange'
            }`}
          >
            {rewards.firstPostClaimed ? <Check size={18} /> : <PenSquare size={17} />}
          </div>
          <div className="reward-task-info">
            <strong>
              {rewards.firstPostClaimed
                ? '1st Post Published Today!'
                : 'Publish Your 1st Post'}
            </strong>
            <span>
              {rewards.firstPostClaimed
                ? 'Bonus +100 points added to your account'
                : 'Share a post today & get +100 Points!'}
            </span>
          </div>
          <span
            className={`reward-pts-badge ${
              rewards.firstPostClaimed ? 'claimed' : ''
            }`}
          >
            {rewards.firstPostClaimed ? 'Claimed' : '+100 Pts'}
          </span>
          <ChevronRight size={17} color="var(--gold-text)" />
        </button>

        <div className="reward-task-row reward-task-blue">
          <div className="reward-task-blue-top">
            <div className="reward-icon-circle reward-icon-blue">
              <Heart size={17} fill="#ffffff" />
            </div>
            <div className="reward-task-info">
              <strong>Like &amp; Comment on Posts</strong>
              <span>+5 Pts per post • Like &amp; comment same post</span>
            </div>
            <span className="reward-progress-badge">
              {rewards.interactionsToday} / {rewards.interactionsGoal}
            </span>
          </div>
          <div className="reward-progress-track">
            <div
              className="reward-progress-fill"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
