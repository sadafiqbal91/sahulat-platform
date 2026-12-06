import { useCallback, useEffect, useState } from 'react'
import { Check, FileText, RefreshCw, X } from 'lucide-react'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import Spinner from '../components/Spinner'
import VerificationBadge from '../components/VerificationBadge'
import { formatCategory, getDocumentUrl } from '../utils/provider'
import AdminBookings from '../components/AdminBookings'
import AdminOverview from '../components/AdminOverview'
import SkeletonList from '../components/SkeletonList'

const statuses = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
]

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [status, setStatus] = useState('pending')
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [actionId, setActionId] = useState('')
  const [rejectingId, setRejectingId] = useState('')
  const [reasons, setReasons] = useState({})

  const loadApplications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/api/admin/providers', { params: { status } })
      setProviders(data.providers)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load provider applications.')
      setProviders([])
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    if (activeTab === 'providers') loadApplications()
  }, [activeTab, loadApplications])

  const actOnApplication = async (providerId, action) => {
    setActionId(providerId)
    setError('')
    setSuccess('')
    try {
      const request = action === 'verify'
        ? api.patch(`/api/admin/providers/${providerId}/verify`)
        : api.patch(`/api/admin/providers/${providerId}/reject`, { reason: reasons[providerId] || '' })
      const { data } = await request
      setSuccess(data.message)
      setRejectingId('')
      setReasons((current) => ({ ...current, [providerId]: '' }))
      await loadApplications()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this application.')
    } finally {
      setActionId('')
    }
  }

  return (
    <main className="dashboard-page container admin-applications">
      <div className="dashboard-topline">
        <span>SAHULAT WORKSPACE</span>
        <span className="role-badge">Administrator</span>
      </div>
      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-greeting">Sahulat operations</p>
          <h1>Admin dashboard</h1>
          <p className="dashboard-subtitle">Monitor service activity, bookings, and provider applications.</p>
        </div>
        {activeTab === 'providers' && (
          <Button variant="outline" onClick={loadApplications} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </Button>
        )}
      </section>

      <div className="application-tabs admin-tabs" role="tablist" aria-label="Admin dashboard sections">
        {[
          { value: 'overview', label: 'Overview' },
          { value: 'bookings', label: 'Bookings' },
          { value: 'providers', label: 'Providers' },
        ].map((item) => (
          <button
            type="button"
            className={`application-tab${activeTab === item.value ? ' application-tab--active' : ''}`}
            role="tab"
            aria-selected={activeTab === item.value}
            key={item.value}
            onClick={() => { setActiveTab(item.value); setSuccess(''); setError('') }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' ? <AdminOverview /> : activeTab === 'bookings' ? <AdminBookings /> : (
        <>
          {success && <div className="form-success" role="status">{success}</div>}
          {error && <div className="form-alert" role="alert">{error}</div>}
          <div className="application-tabs" role="tablist" aria-label="Filter provider applications">
            {statuses.map((item) => (
              <button
                type="button"
                className={`application-tab${status === item.value ? ' application-tab--active' : ''}`}
                role="tab"
                aria-selected={status === item.value}
                key={item.value}
                onClick={() => { setStatus(item.value); setSuccess(''); setError('') }}
              >
                {item.label}
              </button>
            ))}
          </div>
          {loading ? (
            <SkeletonList className="application-grid" itemClass="application-card" count={4} />
          ) : providers.length === 0 && !error ? (
            <Card className="applications-empty">
              <span className="dashboard-empty__icon"><FileText size={23} /></span>
              <h2>No {status} applications</h2>
              <p>Provider applications with this status will appear here.</p>
            </Card>
          ) : (
            <div className="application-grid">
              {providers.map((provider) => (
                <Card className="application-card" key={provider._id}>
                  <div className="application-card__top">
                    <div className="application-avatar">{provider.user?.name?.slice(0, 1)?.toUpperCase() || 'P'}</div>
                    <VerificationBadge status={provider.verificationStatus} />
                  </div>
                  <h2>{provider.user?.name}</h2>
                  <a className="application-card__email" href={`mailto:${provider.user?.email}`}>{provider.user?.email}</a>
                  <div className="application-meta">
                    <span><strong>Category</strong>{formatCategory(provider.category)}</span>
                    <span><strong>Area</strong>{provider.area || 'Not provided'}</span>
                  </div>
                  {provider.bio && <p className="application-card__bio">{provider.bio}</p>}
                  {provider.rejectionReason && <div className="application-reason"><strong>Rejection reason</strong><p>{provider.rejectionReason}</p></div>}
                  <div className="application-documents">
                    <strong>Documents <span>{provider.documents?.length || 0}</span></strong>
                    {provider.documents?.length ? (
                      <ul>
                        {provider.documents.map((document, index) => (
                          <li key={`${document.url}-${index}`}>
                            <FileText size={14} />
                            <a href={getDocumentUrl(document.url)} target="_blank" rel="noreferrer">{document.originalName}</a>
                          </li>
                        ))}
                      </ul>
                    ) : <p>No documents submitted.</p>}
                  </div>
                  {status !== 'verified' && (
                    <div className="application-actions">
                      {status === 'rejected' ? (
                        <Button disabled={actionId === provider._id} onClick={() => actOnApplication(provider._id, 'verify')}>
                          <Check size={15} /> Verify
                        </Button>
                      ) : (
                        <>
                          <Button disabled={actionId === provider._id} onClick={() => actOnApplication(provider._id, 'verify')}>
                            {actionId === provider._id ? <Spinner /> : <Check size={15} />} Verify
                          </Button>
                          <Button
                            variant="outline"
                            disabled={actionId === provider._id}
                            onClick={() => setRejectingId(rejectingId === provider._id ? '' : provider._id)}
                          >
                            <X size={15} /> Reject
                          </Button>
                        </>
                      )}
                      {rejectingId === provider._id && (
                        <div className="reject-inline">
                          <label className="field__label" htmlFor={`reason-${provider._id}`}>Reason for rejection</label>
                          <textarea
                            id={`reason-${provider._id}`}
                            className="field__input field__textarea"
                            rows="2"
                            value={reasons[provider._id] || ''}
                            onChange={(event) => setReasons((current) => ({ ...current, [provider._id]: event.target.value }))}
                            placeholder="Explain what needs to be updated"
                          />
                          <div className="reject-inline__actions">
                            <Button
                              variant="outline"
                              disabled={actionId === provider._id}
                              onClick={() => actOnApplication(provider._id, 'reject')}
                            >
                              {actionId === provider._id ? <Spinner /> : <X size={14} />} Confirm rejection
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  )
}
