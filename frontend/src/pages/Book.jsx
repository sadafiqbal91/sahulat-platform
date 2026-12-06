import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, ShieldCheck } from 'lucide-react'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Spinner from '../components/Spinner'
import { formatCategory } from '../utils/provider'

function minimumDateTime() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function Book() {
  const { providerId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [provider, setProvider] = useState(
    location.state?.provider?.userId === providerId ? location.state.provider : null
  )
  const [services, setServices] = useState([])
  const [pageLoading, setPageLoading] = useState(!location.state?.provider)
  const [servicesLoading, setServicesLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdBooking, setCreatedBooking] = useState(null)
  const minDateTime = useMemo(minimumDateTime, [])
  const { register, handleSubmit, formState: { errors } } = useForm()

  useEffect(() => {
    if (provider) return undefined
    let active = true
    async function loadProvider() {
      try {
        const { data } = await api.get('/api/providers')
        const match = data.providers.find((item) => item.userId === providerId)
        if (active && match) setProvider(match)
        else if (active) setError('This verified provider could not be found.')
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load this provider.')
      } finally {
        if (active) setPageLoading(false)
      }
    }
    loadProvider()
    return () => { active = false }
  }, [provider, providerId])

  useEffect(() => {
    if (!provider?.category) return undefined
    let active = true
    async function loadServices() {
      setServicesLoading(true)
      setError('')
      try {
        const { data } = await api.get('/api/services', { params: { category: provider.category } })
        if (active) setServices(data.services)
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load services for this provider.')
      } finally {
        if (active) setServicesLoading(false)
      }
    }
    loadServices()
    return () => { active = false }
  }, [provider])

  const onSubmit = async (values) => {
    setError('')
    const scheduledDate = new Date(values.scheduledAt)
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      setError('Choose a future date and time for your service.')
      return
    }
    setSubmitting(true)
    try {
      const { data } = await api.post('/api/bookings', {
        serviceId: values.serviceId,
        providerId,
        address: values.address,
        area: values.area,
        scheduledAt: scheduledDate.toISOString(),
        notes: values.notes,
      })
      setCreatedBooking(data.booking)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create your booking.')
    } finally {
      setSubmitting(false)
    }
  }

  if (pageLoading || servicesLoading) {
    return <main className="dashboard-page container"><Spinner label="Loading booking details" fullPage /></main>
  }

  if (createdBooking) {
    return (
      <main className="booking-page container">
        <Card className="booking-success">
          <span className="booking-success__icon"><ShieldCheck size={25} /></span>
          <span className="eyebrow">REQUEST SENT</span>
          <h1>Your booking is in.</h1>
          <p>We’ve sent your request to {provider?.name}. Keep this tracking number handy.</p>
          <strong className="booking-success__tracking">{createdBooking.trackingNumber}</strong>
          <Button onClick={() => navigate(`/bookings/${createdBooking._id}`)}>
            View booking <ArrowRight size={16} />
          </Button>
        </Card>
      </main>
    )
  }

  return (
    <main className="booking-page container">
      <Link to="/providers" className="booking-back"><ArrowLeft size={15} /> Back to providers</Link>
      <div className="booking-layout">
        <section className="booking-intro">
          <span className="eyebrow">NEW SERVICE REQUEST</span>
          <h1>Let’s get it taken care of.</h1>
          <p>Share a few details so your provider can prepare for the visit.</p>
          {provider && (
            <Card className="booking-provider">
              <span className="public-provider-avatar"><ShieldCheck size={22} /></span>
              <div><strong>{provider.name}</strong><span>{formatCategory(provider.category)} · {provider.area}</span></div>
              <span className="verification-badge verification-badge--verified">Verified</span>
            </Card>
          )}
        </section>
        <Card className="booking-form-card">
          {error && <div className="form-alert" role="alert">{error}</div>}
          <form className="booking-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="booking-service">Service</label>
              <select
                className="field__input field__select"
                id="booking-service"
                disabled={!services.length}
                {...register('serviceId', { required: 'Choose a service' })}
              >
                <option value="">Select a service</option>
                {services.map((service) => (
                  <option value={service._id} key={service._id}>
                    {service.name} — PKR {Number(service.basePrice).toLocaleString('en-PK')}
                  </option>
                ))}
              </select>
              {errors.serviceId && <p className="field__error">{errors.serviceId.message}</p>}
              {!services.length && !error && <p className="field__error">No active services are available in this category yet.</p>}
            </div>
            <div className="booking-form__row">
              <Input
                label="Area"
                id="booking-area"
                placeholder="e.g. DHA, Lahore"
                error={errors.area?.message}
                {...register('area', { required: 'Area is required' })}
              />
              <Input
                label="Scheduled date and time"
                id="booking-scheduled-at"
                type="datetime-local"
                min={minDateTime}
                error={errors.scheduledAt?.message}
                {...register('scheduledAt', {
                  required: 'Choose a date and time',
                  validate: (value) => new Date(value) > new Date() || 'Choose a future date and time',
                })}
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="booking-address">Service address</label>
              <textarea
                id="booking-address"
                className="field__input field__textarea"
                rows="3"
                placeholder="House number, street and any helpful directions"
                {...register('address', { required: 'Service address is required' })}
              />
              {errors.address && <p className="field__error">{errors.address.message}</p>}
            </div>
            <div className="field">
              <label className="field__label" htmlFor="booking-notes">Notes <span className="optional-label">Optional</span></label>
              <textarea
                id="booking-notes"
                className="field__input field__textarea"
                rows="3"
                placeholder="Anything else your provider should know?"
                {...register('notes', { maxLength: { value: 1000, message: 'Keep notes under 1000 characters' } })}
              />
              {errors.notes && <p className="field__error">{errors.notes.message}</p>}
            </div>
            <div className="booking-form__foot">
              <span><MapPin size={14} /> Your provider will see your location details.</span>
              <Button type="submit" disabled={submitting || !provider || !services.length}>
                {submitting ? <><Spinner /> Sending…</> : <>Request booking <CalendarDays size={16} /></>}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  )
}
