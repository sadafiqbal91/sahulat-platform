import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Search, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import VerificationBadge from '../components/VerificationBadge'
import SkeletonList from '../components/SkeletonList'
import { useAuth } from '../context/AuthContext'
import { formatCategory } from '../utils/provider'

const categories = [
  { value: '', label: 'All categories' },
  { value: 'home', label: 'Home services' },
  { value: 'health', label: 'Health' },
  { value: 'tutoring', label: 'Tutoring' },
  { value: 'bills', label: 'Bills' },
]

export default function Providers() {
  const { user } = useAuth()
  const [category, setCategory] = useState('')
  const [areaInput, setAreaInput] = useState('')
  const [filters, setFilters] = useState({ category: '', area: '' })
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadProviders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/api/providers', { params: filters })
      setProviders(data.providers)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load verified providers.')
      setProviders([])
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadProviders()
  }, [loadProviders])

  const applyFilters = (event) => {
    event.preventDefault()
    setFilters({ category, area: areaInput.trim() })
  }

  return (
    <main className="providers-page container">
      <section className="providers-heading">
        <div>
          <span className="eyebrow"><ShieldCheck size={15} /> TRUSTED LOCAL PROFESSIONALS</span>
          <h1>Meet verified providers.</h1>
          <p>Browse providers reviewed by the Sahulat team and find the right help for your area.</p>
        </div>
      </section>

      <form className="provider-filters" onSubmit={applyFilters}>
        <div className="field">
          <label className="field__label" htmlFor="provider-filter-category">Service category</label>
          <select
            id="provider-filter-category"
            className="field__input field__select"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="provider-filter-area">Area</label>
          <input
            id="provider-filter-area"
            className="field__input"
            value={areaInput}
            onChange={(event) => setAreaInput(event.target.value)}
            placeholder="Search by area"
          />
        </div>
        <Button type="submit"><Search size={16} /> Find providers</Button>
      </form>

      {loading ? (
        <SkeletonList className="public-provider-grid" itemClass="public-provider-card" count={3} />
      ) : error ? (
        <div className="form-alert" role="alert">{error}</div>
      ) : providers.length === 0 ? (
        <Card className="applications-empty">
          <span className="dashboard-empty__icon"><Search size={22} /></span>
          <h2>No providers found</h2>
          <p>Try a different category or area, or check back as more providers join Sahulat.</p>
        </Card>
      ) : (
        <div className="public-provider-grid">
          {providers.map((provider) => (
            <Card className="public-provider-card" key={provider._id}>
              <div className="public-provider-card__top">
                <span className="public-provider-avatar"><UserRound size={23} /></span>
                <VerificationBadge status="verified" />
              </div>
              <h2>{provider.name}</h2>
              <span className="public-provider-card__category">{formatCategory(provider.category)}</span>
              <p>{provider.bio || 'A verified Sahulat service provider.'}</p>
              <div className="public-provider-card__area">{provider.area || 'Area not specified'}</div>
              <div className="public-provider-card__action">
                {!user ? (
                  <Link
                    to="/login"
                    state={{ from: { pathname: `/book/${provider.userId}` } }}
                    className="provider-book-link"
                  >
                    Log in to book <ArrowRight size={15} />
                  </Link>
                ) : user.role === 'customer' ? (
                  <Link
                    to={`/book/${provider.userId}`}
                    state={{ provider }}
                    className="provider-book-link"
                  >
                    Book <ArrowRight size={15} />
                  </Link>
                ) : (
                  <span className="provider-book-note">Bookings are for customers</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  )
}
