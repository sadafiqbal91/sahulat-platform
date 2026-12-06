import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, CreditCard, ExternalLink, MapPin, Wallet } from 'lucide-react'
import api from '../api/axios'
import BookingStatusBadge from '../components/BookingStatusBadge'
import Button from '../components/Button'
import Card from '../components/Card'
import Spinner from '../components/Spinner'
import { useSocket } from '../context/SocketContext'
import SkeletonList from '../components/SkeletonList'

function createIdempotencyKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function CustomerDashboard() {
  const { socket } = useSocket()
  const [bookings, setBookings] = useState([])
  const [walletBalance, setWalletBalance] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(true)
  const [walletLoading, setWalletLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [walletError, setWalletError] = useState('')
  const [walletMessage, setWalletMessage] = useState('')
  const [topupAmount, setTopupAmount] = useState('')
  const [topupLoading, setTopupLoading] = useState(false)
  const [actionBookingId, setActionBookingId] = useState('')
  const paymentKeys = useRef(new Map())
  const topupKeys = useRef(new Map())

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true)
    setBookingsError('')
    try {
      const { data } = await api.get('/api/bookings/my')
      setBookings(data.bookings)
    } catch (error) {
      setBookingsError(error.response?.data?.message || 'Could not load your bookings.')
    } finally {
      setBookingsLoading(false)
    }
  }, [])

  const loadWallet = useCallback(async () => {
    setWalletLoading(true)
    setWalletError('')
    try {
      const { data } = await api.get('/api/wallet')
      setWalletBalance(data.walletBalance)
      setTransactions(data.transactions)
    } catch (error) {
      setWalletError(error.response?.data?.message || 'Could not load your wallet.')
    } finally {
      setWalletLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBookings()
    loadWallet()
  }, [loadBookings, loadWallet])

  useEffect(() => {
    if (!socket) return undefined
    const refreshBookings = () => {
      loadBookings()
      loadWallet()
    }
    socket.on('booking:updated', refreshBookings)
    return () => socket.off('booking:updated', refreshBookings)
  }, [socket, loadBookings, loadWallet])

  const topUp = async (event) => {
    event.preventDefault()
    const amount = Number(topupAmount)
    if (!Number.isFinite(amount) || amount < 100 || amount > 10000) {
      setWalletError('Choose an amount between PKR 100 and PKR 10,000.')
      return
    }
    const keyName = String(amount)
    const key = topupKeys.current.get(keyName) || createIdempotencyKey()
    topupKeys.current.set(keyName, key)
    setTopupLoading(true)
    setWalletError('')
    setWalletMessage('')
    try {
      const { data } = await api.post('/api/wallet/topup', { amount }, {
        headers: { 'Idempotency-Key': key },
      })
      topupKeys.current.delete(keyName)
      setWalletBalance(data.walletBalance)
      setTopupAmount('')
      setWalletMessage('Funds added to your wallet.')
      await loadWallet()
    } catch (error) {
      setWalletError(error.response?.data?.message || 'Could not add funds. You can retry safely.')
    } finally {
      setTopupLoading(false)
    }
  }

  const payForBooking = async (booking) => {
    const key = paymentKeys.current.get(booking._id) || createIdempotencyKey()
    paymentKeys.current.set(booking._id, key)
    setActionBookingId(booking._id)
    setBookingsError('')
    setWalletError('')
    try {
      const { data } = await api.post('/api/wallet/pay', { bookingId: booking._id }, {
        headers: { 'Idempotency-Key': key },
      })
      paymentKeys.current.delete(booking._id)
      setWalletBalance(data.walletBalance)
      await Promise.all([loadBookings(), loadWallet()])
    } catch (error) {
      setBookingsError(error.response?.data?.message || 'Payment failed. Retry safely with the same payment attempt.')
    } finally {
      setActionBookingId('')
    }
  }

  const cancelBooking = async (booking) => {
    setActionBookingId(booking._id)
    setBookingsError('')
    try {
      await api.patch(`/api/bookings/${booking._id}/status`, {
        status: 'Cancelled',
        note: 'Cancelled by customer',
      })
      await Promise.all([loadBookings(), loadWallet()])
    } catch (error) {
      setBookingsError(error.response?.data?.message || 'Could not cancel this booking.')
    } finally {
      setActionBookingId('')
    }
  }

  return (
    <main className="dashboard-page container customer-dashboard">
      <div className="dashboard-topline">
        <span>SAHULAT WORKSPACE</span>
        <span className="role-badge">Customer</span>
      </div>
      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-greeting">Your Sahulat account</p>
          <h1>Everything in one place.</h1>
          <p className="dashboard-subtitle">Track your services and manage your wallet.</p>
        </div>
        <Link to="/providers" className="dashboard-discover">Find a provider <ArrowUpRight size={16} /></Link>
      </section>

      <Card className="wallet-card">
        <div className="wallet-card__summary">
          <span className="wallet-card__icon"><Wallet size={21} /></span>
          <div>
            <span className="wallet-card__label">WALLET BALANCE</span>
            {walletLoading ? <div className="wallet-card__loading"><Spinner label="Loading wallet balance" /></div> : (
              <strong>{walletBalance === null ? '—' : `PKR ${Number(walletBalance).toLocaleString('en-PK')}`}</strong>
            )}
          </div>
        </div>
        <form className="wallet-topup" onSubmit={topUp}>
          <label htmlFor="wallet-topup-amount">Add funds</label>
          <div className="wallet-topup__controls">
            <div className="wallet-amount-input"><span>PKR</span><input
              id="wallet-topup-amount"
              type="number"
              min="100"
              max="10000"
              step="1"
              value={topupAmount}
              onChange={(event) => setTopupAmount(event.target.value)}
              placeholder="Amount"
              aria-label="Top-up amount in Pakistani rupees"
            /></div>
            <Button type="submit" disabled={topupLoading || walletLoading}>
              {topupLoading ? <><Spinner /> Adding…</> : <>Add funds <ArrowUpRight size={15} /></>}
            </Button>
          </div>
        </form>
      </Card>
      {walletError && <div className="form-alert customer-alert" role="alert">{walletError}</div>}
      {walletMessage && <div className="form-success customer-alert" role="status">{walletMessage}</div>}

      <div className="customer-dashboard__section-heading">
        <div><span className="eyebrow">YOUR SERVICE ACTIVITY</span><h2>My bookings</h2></div>
        <Link to="/providers">Explore providers <ArrowUpRight size={14} /></Link>
      </div>
      {bookingsError && <div className="form-alert" role="alert">{bookingsError}</div>}
      {bookingsLoading ? (
        <SkeletonList className="customer-booking-list" itemClass="customer-booking-card" count={3} />
      ) : bookings.length === 0 && !bookingsError ? (
        <Card className="customer-bookings-empty">
          <span className="dashboard-empty__icon"><CalendarDays size={23} /></span>
          <h2>No bookings yet</h2>
          <p>When you request a service, its status and payment details will show up here.</p>
          <Link to="/providers"><Button>Find a provider <ArrowUpRight size={15} /></Button></Link>
        </Card>
      ) : (
        <div className="customer-booking-list">
          {bookings.map((booking) => {
            const canCancel = ['Requested', 'Accepted'].includes(booking.status)
            const canPay = booking.paymentStatus === 'unpaid' && booking.status !== 'Cancelled'
            return (
              <Card className="customer-booking-card" key={booking._id}>
                <div className="customer-booking-card__top">
                  <div><span className="customer-booking-card__tracking">TRACKING NUMBER</span><strong>{booking.trackingNumber}</strong></div>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <div className="customer-booking-card__main">
                  <div>
                    <h3>{booking.service?.name || 'Service booking'}</h3>
                    <p>{booking.provider?.name ? `Provider: ${booking.provider.name}` : 'Provider pending'}</p>
                  </div>
                  <div className={`payment-badge payment-badge--${booking.paymentStatus}`}>
                    <CreditCard size={13} /> {booking.paymentStatus}
                  </div>
                </div>
                <div className="customer-booking-card__facts">
                  <span><CalendarDays size={14} /> {formatDate(booking.scheduledAt)}</span>
                  <span><MapPin size={14} /> {booking.area}</span>
                  <strong>PKR {Number(booking.price).toLocaleString('en-PK')}</strong>
                </div>
                <div className="customer-booking-card__actions">
                  {canPay && <Button disabled={Boolean(actionBookingId)} onClick={() => payForBooking(booking)}>
                    {actionBookingId === booking._id ? <><Spinner /> Paying…</> : <>Pay with wallet <Wallet size={14} /></>}
                  </Button>}
                  {canCancel && <Button variant="outline" disabled={Boolean(actionBookingId)} onClick={() => cancelBooking(booking)}>Cancel</Button>}
                  <Link to={`/bookings/${booking._id}`}>View <ExternalLink size={13} /></Link>
                  <Link to={`/bookings/${booking._id}/receipt`}>Receipt <ExternalLink size={13} /></Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {!walletLoading && transactions.length > 0 && (
        <section className="wallet-history">
          <h2>Recent wallet activity</h2>
          <Card className="wallet-history__card">
            {transactions.slice(0, 5).map((transaction) => (
              <div className="wallet-transaction" key={transaction._id}>
                <span className={`wallet-transaction__icon wallet-transaction__icon--${transaction.type}`}>
                  {transaction.type === 'credit' ? <ArrowUpRight size={15} /> : <CreditCard size={14} />}
                </span>
                <div><strong>{transaction.type === 'credit' ? 'Wallet credit' : 'Booking payment'}</strong>
                  <span>{transaction.booking?.trackingNumber || (transaction.type === 'credit' ? 'Wallet top-up' : 'Wallet payment')} · {formatDate(transaction.createdAt)}</span></div>
                <b className={`wallet-transaction__amount wallet-transaction__amount--${transaction.type}`}>
                  {transaction.type === 'credit' ? '+' : '−'} PKR {Number(transaction.amount).toLocaleString('en-PK')}
                </b>
              </div>
            ))}
          </Card>
        </section>
      )}
    </main>
  )
}
