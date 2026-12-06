import { useEffect, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import BookingStatusBadge from './BookingStatusBadge'
import Card from './Card'

const statuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled']
const categories = [
  { value: 'home', label: 'Home services' },
  { value: 'health', label: 'Health' },
  { value: 'tutoring', label: 'Tutoring' },
  { value: 'bills', label: 'Bills' },
]

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function BookingSkeletons() {
  return (
    <div className="admin-booking-skeletons" role="status" aria-label="Loading bookings">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="admin-booking-skeleton" key={index}>
          <span className="skeleton-line skeleton-line--short" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--medium" />
        </div>
      ))}
    </div>
  )
}

function BookingLink({ booking }) {
  return <Link className="admin-booking-link" to={`/bookings/${booking._id}`}>View <ArrowUpRight size={13} /></Link>
}

export default function AdminBookings() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    area: '',
    paymentStatus: '',
    startDate: '',
    endDate: '',
  })
  const [page, setPage] = useState(1)
  const [bookings, setBookings] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true
    const params = { page, limit: 10 }
    if (search) params.search = search
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value
    })
    setLoading(true)
    setError('')
    api.get('/api/admin/bookings', { params })
      .then(({ data }) => {
        if (!active) return
        setBookings(data.bookings)
        setPagination(data.pagination)
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError.response?.data?.message || 'Could not load bookings.')
        setBookings([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [page, search, filters])

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  return (
    <section className="admin-bookings">
      <div className="admin-bookings__heading">
        <div><span className="eyebrow">MARKETPLACE ACTIVITY</span><h2>All bookings</h2></div>
        <span className="admin-bookings__total">{pagination.total.toLocaleString()} results</span>
      </div>
      <div className="admin-booking-filters">
        <label className="admin-booking-search">
          <Search size={16} />
          <span className="sr-only">Search bookings</span>
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search tracking number, customer, provider, or area"
          />
        </label>
        <label className="admin-filter-field">
          <span>Status</span>
          <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((status) => <option value={status} key={status}>{status}</option>)}
          </select>
        </label>
        <label className="admin-filter-field">
          <span>Category</span>
          <select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option value={category.value} key={category.value}>{category.label}</option>)}
          </select>
        </label>
        <label className="admin-filter-field">
          <span>Payment</span>
          <select value={filters.paymentStatus} onChange={(event) => updateFilter('paymentStatus', event.target.value)}>
            <option value="">All payments</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </label>
        <label className="admin-filter-field">
          <span>Area contains</span>
          <input value={filters.area} onChange={(event) => updateFilter('area', event.target.value)} placeholder="e.g. Lahore" maxLength="100" />
        </label>
        <label className="admin-filter-field">
          <span>Created from</span>
          <input type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} />
        </label>
        <label className="admin-filter-field">
          <span>Created to</span>
          <input type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} />
        </label>
      </div>

      {error && <div className="form-alert" role="alert">{error}</div>}
      {loading ? <BookingSkeletons /> : bookings.length === 0 && !error ? (
        <Card className="admin-bookings-empty">
          <span className="admin-empty__icon"><Search size={20} /></span>
          <h3>No matching bookings</h3>
          <p>Try adjusting your search or filters.</p>
        </Card>
      ) : !error && (
        <>
          <div className="admin-booking-table-wrap">
            <table className="admin-booking-table">
              <thead>
                <tr><th>Tracking</th><th>Service</th><th>Customer</th><th>Provider</th><th>Area</th><th>Status</th><th>Payment</th><th>Created</th><th /></tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td><strong>{booking.trackingNumber}</strong></td>
                    <td>{booking.service?.name || 'Service unavailable'}</td>
                    <td>{booking.customer?.name || 'Customer unavailable'}</td>
                    <td>{booking.provider?.name || 'Unassigned'}</td>
                    <td>{booking.area}</td>
                    <td><BookingStatusBadge status={booking.status} /></td>
                    <td><span className={`payment-badge payment-badge--${booking.paymentStatus}`}>{booking.paymentStatus}</span></td>
                    <td>{formatDate(booking.createdAt)}</td>
                    <td><BookingLink booking={booking} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-booking-mobile-list">
            {bookings.map((booking) => (
              <Card className="admin-booking-mobile-card" key={booking._id}>
                <div className="admin-booking-mobile-card__top">
                  <strong>{booking.trackingNumber}</strong>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <h3>{booking.service?.name || 'Service unavailable'}</h3>
                <dl>
                  <div><dt>Customer</dt><dd>{booking.customer?.name || 'Customer unavailable'}</dd></div>
                  <div><dt>Provider</dt><dd>{booking.provider?.name || 'Unassigned'}</dd></div>
                  <div><dt>Area</dt><dd>{booking.area}</dd></div>
                  <div><dt>Payment</dt><dd><span className={`payment-badge payment-badge--${booking.paymentStatus}`}>{booking.paymentStatus}</span></dd></div>
                  <div><dt>Created</dt><dd>{formatDate(booking.createdAt)}</dd></div>
                </dl>
                <BookingLink booking={booking} />
              </Card>
            ))}
          </div>
          <nav className="admin-pagination" aria-label="Booking pages">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading}>Previous</button>
            <span>Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= pagination.totalPages || loading}
            >Next</button>
          </nav>
        </>
      )}
    </section>
  )
}
