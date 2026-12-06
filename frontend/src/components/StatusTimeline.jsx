import { Check } from 'lucide-react'

const timelineStatuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled']

function formatTimestamp(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function StatusTimeline({ statusHistory = [], currentStatus }) {
  const historyByStatus = new Map()
  statusHistory.forEach((entry) => historyByStatus.set(entry.status, entry))

  return (
    <ol className="status-timeline" aria-label="Booking status history">
      {timelineStatuses.map((status) => {
        const entry = historyByStatus.get(status)
        const current = currentStatus === status
        const branch = status === 'Cancelled'
        return (
          <li
            key={status}
            className={[
              'status-timeline__step',
              entry ? 'status-timeline__step--complete' : '',
              current ? 'status-timeline__step--current' : '',
              branch ? 'status-timeline__step--branch' : '',
            ].filter(Boolean).join(' ')}
          >
            <span className="status-timeline__marker">
              {entry ? <Check size={13} strokeWidth={2.5} /> : null}
            </span>
            <div className="status-timeline__content">
              <strong>{status}{current && <span className="status-timeline__current-label">Current</span>}</strong>
              {entry ? (
                <>
                  <time dateTime={new Date(entry.timestamp || entry.at).toISOString()}>
                    {formatTimestamp(entry.timestamp || entry.at)}
                  </time>
                  {entry.note && <p>{entry.note}</p>}
                </>
              ) : (
                <span className="status-timeline__pending">Not reached</span>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
