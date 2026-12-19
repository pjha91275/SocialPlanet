const TABS = [
  { key: 'all', label: 'All Post' },
  { key: 'for_you', label: 'For You' },
  { key: 'most_liked', label: 'Most Liked' },
  { key: 'most_commented', label: 'Most Commented' },
  { key: 'most_shared', label: 'Most Shared' },
  { key: 'promotions', label: 'Promotions' },
  { key: 'my_posts', label: 'My Posts' },
];

export default function FeedTabs({ activeTab, onChange, isAuthenticated }) {
  const visibleTabs = isAuthenticated
    ? TABS
    : TABS.filter((tab) => tab.key !== 'my_posts');

  return (
    <div className="feed-tabs-scroll" role="tablist" aria-label="Feed filter tabs">
      {visibleTabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.key}
          className={`feed-tab-pill ${activeTab === tab.key ? 'active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
