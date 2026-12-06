import { useEffect, useState } from 'react'
import { Activity, CalendarDays, CircleDollarSign, ClipboardList, UsersRound } from 'lucide-react'
import api from '../api/axios'
import Card from './Card'

function SkeletonCard({ className = '' }) {
  return (
    <div className={`skeleton-card ${className}`} aria-hidden="true">
      <span className="skeleton-line skeleton-line--short" />
      <span className="skeleton-line skeleton-line--large" />
      <span className="skeleton-line" />
    </div>
  )
}

function BarChart({ title, rows, labelKey, emptyText, compact = false }) {
  const maximum = Math.max(1, ...rows.map((row) => row.count))
  const visibleRows = compact ? rows.slice(0, 7) : rows
  return (
    <Card className={`admin-chart-card${compact ? ' admin-chart-card--compact' : ''}`}>
      <h2>{title}</h2>
      {visibleRows.length === 0 || visibleRows.every((row) => row.count === 0) ? (
        <p className="admin-chart-empty">{emptyText}</p>
      ) : (
        <div className="admin-bars" role="list" aria-label={title}>
          {visibleRows.map((row) => {
            const label = row[labelKey]
            const width = row.count ? Math.max(2, (row.count / maximum) * 100) : 0
            return (
              <div className="admin-bar-row" role="listitem" key={label}>
                <span className="admin-bar-row__label" title={label}>{label}</span>
                <span className="admin-bar-row__track">
                  <span
                    className="admin-bar-row__fill"
                    style={{ width: `${width}%` }}
                    role="progressbar"
                    aria-label={`${label} bookings`}
                    aria-valuemin="0"
                    aria-valuemax={maximum}
                    aria-valuenow={row.count}
                  />
                </span>
                <strong>{row.count}</strong>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/api/admin/stats')
      .then(({ data }) => {
        if (active) setStats(data.stats)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load dashboard statistics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  if (loading) {
    return (
      <section className="admin-overview" aria-label="Loading dashboard statistics">
        <div className="admin-stat-grid">{Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />)}</div>
        <div className="admin-chart-grid">{Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />)}</div>
      </section>
    )
  }
  if (error) return <div className="form-alert" role="alert">{error}</div>
  if (!stats || stats.totalBookings === 0) {
    return (
      <Card className="admin-empty">
        <span className="admin-empty__icon"><Activity size={21} /></span>
        <h2>No activity to report yet</h2>
        <p>Booking and revenue summaries will appear here when activity is recorded.</p>
        {stats && <div className="admin-empty__totals">Customers: {stats.totalCustomers} · Providers: {stats.totalProviders}</div>}
      </Card>
    )
  }

  const statCards = [
    { label: 'Total bookings', value: stats.totalBookings.toLocaleString(), icon: ClipboardList, detail: 'All booking statuses' },
    { label: 'Simulated revenue', value: `PKR ${Number(stats.revenue).toLocaleString('en-PK')}`, icon: CircleDollarSign, detail: 'Paid bookings only' },
    { label: 'Active providers', value: stats.activeProviders.toLocaleString(), icon: UsersRound, detail: `${stats.verifiedProviders} verified` },
    { label: 'Customers', value: stats.totalCustomers.toLocaleString(), icon: CalendarDays, detail: `${stats.totalProviders} total providers` },
  ]

  return (
    <section className="admin-overview">
      <div className="admin-stat-grid">
        {statCards.map(({ label, value, icon: Icon, detail }) => (
          <Card className="admin-stat-card" key={label}>
            <div className="admin-stat-card__top"><span>{label}</span><Icon size={18} /></div>
            <strong>{value}</strong>
            <small>{detail}</small>
          </Card>
        ))}
      </div>
      <div className="admin-chart-grid">
        <BarChart title="Bookings by status" rows={stats.bookingsByStatus} labelKey="status" emptyText="No booking statuses to chart." />
        <BarChart title="Bookings by category" rows={stats.bookingsByCategory} labelKey="category" emptyText="No categories to chart." />
        <BarChart title="Bookings by area" rows={stats.bookingsByArea} labelKey="area" emptyText="No areas to chart." compact />
        <BarChart title="Bookings per day · last 14 days" rows={stats.bookingsPerDay} labelKey="date" emptyText="No recent bookings to chart." />
      </div>
    </section>
  )
}
