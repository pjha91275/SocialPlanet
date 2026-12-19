export default function PostSkeleton({ count = 2 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card skeleton-card">
          <div className="skeleton-header">
            <div className="skeleton skeleton-circle" />
            <div className="skeleton-lines">
              <div className="skeleton skeleton-line" style={{ width: '42%' }} />
              <div className="skeleton skeleton-line" style={{ width: '26%' }} />
            </div>
          </div>
          <div className="skeleton skeleton-line" style={{ width: '92%', marginBottom: 8 }} />
          <div className="skeleton skeleton-line" style={{ width: '68%' }} />
          <div className="skeleton skeleton-img" />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
            <div className="skeleton skeleton-line" style={{ width: 64, height: 18 }} />
            <div className="skeleton skeleton-line" style={{ width: 64, height: 18 }} />
            <div className="skeleton skeleton-line" style={{ width: 48, height: 18 }} />
          </div>
        </div>
      ))}
    </>
  );
}
