import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CalendarDays, MapPin, UserRound } from 'lucide-react'
import api from '../api/axios'
import BookingStatusBadge from '../components/BookingStatusBadge'
import Card from '../components/Card'
import Spinner from '../components/Spinner'
import StatusTimeline from '../components/StatusTimeline'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'

function dateLabel(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
}

export default function BookingDetail() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const { id } = useParams()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadBooking() {
      try {
        const { data } = await api.get(`/api/bookings/${id}`)
        if (active) setBooking(data.booking)
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load this booking.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadBooking()
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (!socket) return undefined
    const refreshBooking = (update) => {
      if (String(update.bookingId) !== String(id)) return
      setBooking((current) => {
        if (!current) return current
        let statusHistory = current.statusHistory || []
        if (update.historyEntry) {
          const entryKey = `${update.historyEntry.status}:${update.historyEntry.at}`
          const exists = statusHistory.some((entry) => `${entry.status}:${entry.at}` === entryKey)
          if (!exists) statusHistory = [...statusHistory, update.historyEntry]
        }
        return {
          ...current,
          ...(update.status ? { status: update.status } : {}),
          ...(update.paymentStatus ? { paymentStatus: update.paymentStatus } : {}),
          ...(update.paidAt ? { paidAt: update.paidAt } : {}),
          statusHistory,
        }
      })
      api.get(`/api/bookings/${id}`)
        .then(({ data }) => setBooking(data.booking))
        .catch((requestError) => {
          setError(requestError.response?.data?.message || 'Live booking update received, but details could not be refreshed.')
        })
    }
    socket.on('booking:updated', refreshBooking)
    return () => socket.off('booking:updated', refreshBooking)
  }, [id, socket])

  if (loading) return <main className="dashboard-page container"><Spinner label="Loading booking" fullPage /></main>
  if (error) return <main className="booking-page container"><div className="form-alert" role="alert">{error}</div><Link to="/customer" className="booking-back"><ArrowLeft size={15} /> Return to dashboard</Link></main>
  if (!booking) return null

  return (
    <main className="booking-page container">
      <Link to={user?.role === 'provider' ? '/provider' : user?.role === 'admin' ? '/admin' : '/customer'} className="booking-back"><ArrowLeft size={15} /> Back to dashboard</Link>
      <div className="booking-detail-header">
        <div>
          <span className="eyebrow">BOOKING DETAILS</span>
          <h1>{booking.service?.name || 'Service booking'}</h1>
          <p>Tracking number <strong>{booking.trackingNumber}</strong></p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>
      <div className="booking-detail-grid">
        <Card className="booking-info-card">
          <div className="booking-info-card__heading"><h2>Service information</h2><Link to={`/bookings/${booking._id}/receipt`}>Receipt <ArrowUpRight size={14} /></Link></div>
          <dl className="booking-facts">
            <div><dt>Service</dt><dd>{booking.service?.name}</dd></div>
            <div><dt>Provider</dt><dd>{booking.provider?.name || 'Provider pending'}</dd></div>
            <div><dt>Customer</dt><dd>{booking.customer?.name}</dd></div>
            <div><dt>Date and time</dt><dd><CalendarDays size={14} /> {dateLabel(booking.scheduledAt)}</dd></div>
            <div><dt>Address</dt><dd><MapPin size={14} /> {booking.address}, {booking.area}</dd></div>
            <div><dt>Price</dt><dd>PKR {Number(booking.price).toLocaleString('en-PK')}</dd></div>
            <div><dt>Payment</dt><dd>{booking.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}</dd></div>
          </dl>
          {booking.notes && <div className="booking-notes"><strong>Notes</strong><p>{booking.notes}</p></div>}
          {booking.paidAt && <p className="booking-paid-at"><UserRound size={14} /> Paid on {dateLabel(booking.paidAt)}</p>}
        </Card>
        <Card className="booking-timeline-card">
          <div className="booking-timeline-card__heading"><h2>Booking timeline</h2><span>{booking.statusHistory?.length || 0} updates</span></div>
          <StatusTimeline statusHistory={booking.statusHistory || []} currentStatus={booking.status} />
        </Card>
      </div>
    </main>
  )
}
