const statusClassNames = {
  Requested: 'requested',
  Accepted: 'accepted',
  'On the way': 'on-the-way',
  'In Progress': 'in-progress',
  Completed: 'completed',
  Cancelled: 'cancelled',
}

export default function BookingStatusBadge({ status }) {
  const className = statusClassNames[status] || 'requested'
  return <span className={`booking-status booking-status--${className}`}>{status}</span>
}
