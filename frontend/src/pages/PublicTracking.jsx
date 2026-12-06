import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, MapPin, Search } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import BookingStatusBadge from '../components/BookingStatusBadge'
import Card from '../components/Card'
import Spinner from '../components/Spinner'
import StatusTimeline from '../components/StatusTimeline'

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function PublicTracking() {
  const { trackingNumber } = useParams()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setBooking(null)
    setNotFound(false)
    setError('')

    api.get(`/api/public/track/${encodeURIComponent(trackingNumber)}`)
      .then(({ data }) => {
        if (active) setBooking(data.booking)
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError.response?.status === 404) {
          setNotFound(true)
        } else {
          setError(requestError.response?.data?.message || 'Tracking information could not be loaded.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [trackingNumber])

  if (loading) {
    return <main className="public-track-page container"><Spinner label="Loading tracking information" fullPage /></main>
  }
  if (notFound) {
    return (
      <main className="public-track-page container">
        <Card className="track-result-state">
          <span className="track-result-state__icon"><Search size={21} /></span>
          <h1>We couldn't find that booking.</h1>
          <p>Check the tracking number and try again.</p>
          <Link className="booking-back" to="/track"><ArrowLeft size={15} /> Try another number</Link>
        </Card>
      </main>
    )
  }
  if (error) {
    return (
      <main className="public-track-page container">
        <div className="form-alert" role="alert">{error}</div>
        <Link className="booking-back" to="/track"><ArrowLeft size={15} /> Try another number</Link>
      </main>
    )
  }
  if (!booking) return null

  return (
    <main className="public-track-page container">
      <Link className="booking-back" to="/track"><ArrowLeft size={15} /> Track another booking</Link>
      <section className="public-track-heading">
        <div>
          <span className="eyebrow">PUBLIC BOOKING STATUS</span>
          <h1>{booking.trackingNumber}</h1>
          <p>Only service and progress details are shown on this public page.</p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </section>
      <div className="public-track-grid">
        <Card className="public-track-summary">
          <span className="eyebrow">BOOKING SUMMARY</span>
          <h2>{booking.service?.name || 'Service booking'}</h2>
          <div className="public-track-summary__facts">
            <span><CalendarDays size={15} /> Booked {formatDate(booking.createdAt)}</span>
            <span><MapPin size={15} /> {booking.area}</span>
          </div>
          {booking.service?.category && <span className="public-track-category">{booking.service.category}</span>}
        </Card>
        <Card className="public-track-timeline">
          <div className="public-track-timeline__heading">
            <div><span className="eyebrow">PROGRESS</span><h2>Status timeline</h2></div>
          </div>
          <StatusTimeline statusHistory={booking.statusHistory || []} currentStatus={booking.status} />
        </Card>
      </div>
    </main>
  )
}
