export default function SkeletonList({ count = 3, className = '', itemClass = '' }) {
  return (
    <div className={`skeleton-list ${className}`.trim()} role="status" aria-label="Loading items">
      {Array.from({ length: count }, (_, index) => (
        <div className={`skeleton-card ${itemClass}`.trim()} aria-hidden="true" key={index}>
          <span className="skeleton-line skeleton-line--short" />
          <span className="skeleton-line skeleton-line--large" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--medium" />
        </div>
      ))}
    </div>
  )
}
