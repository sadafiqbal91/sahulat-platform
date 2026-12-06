const labels = {
  pending: 'Pending review',
  verified: 'Verified',
  rejected: 'Rejected',
}

export default function VerificationBadge({ status }) {
  return (
    <span className={`verification-badge verification-badge--${status || 'pending'}`}>
      <span className="verification-badge__dot" />
      {labels[status] || labels.pending}
    </span>
  )
}
