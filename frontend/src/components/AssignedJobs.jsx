import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, MapPin, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import BookingStatusBadge from './BookingStatusBadge'
import Button from './Button'
import Card from './Card'
import Spinner from './Spinner'
import { useSocket } from '../context/SocketContext'
import SkeletonList from './SkeletonList'

const nextAction = {
  Requested: { status: 'Accepted', label: 'Accept job' },
  Accepted: { status: 'On the way', label: 'On the way' },
  'On the way': { status: 'In Progress', label: 'Start job' },
  'In Progress': { status: 'Completed', label: 'Complete job' },
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function AssignedJobs() {
  const { socket } = useSocket()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionId, setActionId] = useState('')

  const loadBookings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/api/bookings/assigned')
      setBookings(data.bookings)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load assigned jobs.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  useEffect(() => {
    if (!socket) return undefined
    socket.on('booking:new', loadBookings)
    socket.on('booking:updated', loadBookings)
    return () => {
      socket.off('booking:new', loadBookings)
      socket.off('booking:updated', loadBookings)
    }
  }, [socket, loadBookings])

  const updateStatus = async (booking, status) => {
    setActionId(booking._id)
    setError('')
    try {
      await api.patch(`/api/bookings/${booking._id}/status`, {
        status,
        note: status === 'Cancelled' ? 'Declined by provider' : undefined,
      })
      await loadBookings()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this job.')
    } finally {
      setActionId('')
    }
  }

  return (
    <section className="assigned-jobs">
      <div className="customer-dashboard__section-heading">
        <div><span className="eyebrow">YOUR SERVICE REQUESTS</span><h2>Assigned jobs</h2></div>
        <Button variant="outline" onClick={loadBookings} disabled={loading}>Refresh</Button>
      </div>
      {error && <div className="form-alert" role="alert">{error}</div>}
      {loading ? (
        <SkeletonList className="customer-booking-list" itemClass="customer-booking-card" count={2} />
      ) : bookings.length === 0 ? (
        <Card className="customer-bookings-empty">
          <span className="dashboard-empty__icon"><CalendarDays size={22} /></span>
          <h2>No assigned jobs yet</h2>
          <p>New service requests assigned to you will appear here.</p>
        </Card>
      ) : (
        <div className="customer-booking-list">
          {bookings.map((booking) => {
            const action = nextAction[booking.status]
            return (
              <Card className="customer-booking-card" key={booking._id}>
                <div className="customer-booking-card__top">
                  <div><span className="customer-booking-card__tracking">TRACKING NUMBER</span><strong>{booking.trackingNumber}</strong></div>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <div className="customer-booking-card__main">
                  <div><h3>{booking.service?.name || 'Service booking'}</h3><p>Customer: {booking.customer?.name || 'Customer'}</p></div>
                  <strong className="assigned-job__price">PKR {Number(booking.price).toLocaleString('en-PK')}</strong>
                </div>
                <div className="customer-booking-card__facts">
                  <span><CalendarDays size={14} /> {formatDate(booking.scheduledAt)}</span>
                  <span><MapPin size={14} /> {booking.area}</span>
                  <span><UserRound size={14} /> {booking.address}</span>
                </div>
                <div className="customer-booking-card__actions">
                  {action && <Button disabled={Boolean(actionId)} onClick={() => updateStatus(booking, action.status)}>
                    {actionId === booking._id ? <><Spinner /> Updating…</> : <>{action.label} <ArrowUpRight size={14} /></>}
                  </Button>}
                  {booking.status === 'Requested' && <Button variant="outline" disabled={Boolean(actionId)} onClick={() => updateStatus(booking, 'Cancelled')}>Decline</Button>}
                  <Link to={`/bookings/${booking._id}`}>View job <ArrowUpRight size={14} /></Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
