import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'

const trackingNumberPattern = /^SH-\d{4}-\d{4}$/

export default function TrackSearch() {
  const [trackingNumber, setTrackingNumber] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = (event) => {
    event.preventDefault()
    const value = trackingNumber.trim().toUpperCase()
    if (!trackingNumberPattern.test(value)) {
      setError('Enter a tracking number in the format SH-YYYY-NNNN.')
      return
    }
    setError('')
    navigate(`/track/${value}`)
  }

  return (
    <main className="public-track-page container">
      <section className="public-track-intro">
        <span className="eyebrow"><Search size={15} /> BOOKING TRACKER</span>
        <h1>Know where things stand.</h1>
        <p>Enter the tracking number from your booking confirmation to see its latest status.</p>
      </section>
      <Card className="track-search-card">
        <form onSubmit={submit} noValidate>
          <Input
            id="tracking-number"
            label="Tracking number"
            value={trackingNumber}
            onChange={(event) => {
              setTrackingNumber(event.target.value)
              setError('')
            }}
            placeholder="SH-2026-0001"
            autoComplete="off"
            maxLength="12"
            error={error}
          />
          <Button type="submit">Track booking <ArrowRight size={16} /></Button>
        </form>
        <p className="track-search-hint">Your tracking page never displays personal or payment details.</p>
      </Card>
    </main>
  )
}
