import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer, ReceiptText } from 'lucide-react'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import Spinner from '../components/Spinner'
import BookingStatusBadge from '../components/BookingStatusBadge'

const QRCodeSVG = lazy(() => import('qrcode.react').then((module) => ({ default: module.QRCodeSVG })))

function formatDate(value) {
  return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' }) : '—'
}

export default function BookingReceipt() {
  const { id } = useParams()
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadReceipt() {
      try {
        const { data } = await api.get(`/api/bookings/${id}/receipt`)
        if (active) setReceipt(data.receipt)
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load this receipt.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadReceipt()
    return () => { active = false }
  }, [id])

  if (loading) return <main className="dashboard-page container"><Spinner label="Loading receipt" fullPage /></main>
  if (error) return <main className="booking-page container"><div className="form-alert" role="alert">{error}</div></main>
  if (!receipt) return null
  const trackingUrl = `${window.location.origin}/track/${receipt.trackingNumber}`

  return (
    <main className="receipt-page container">
      <div className="receipt-toolbar">
        <Link to={`/bookings/${id}`} className="booking-back"><ArrowLeft size={15} /> Booking details</Link>
        <Button variant="outline" onClick={() => window.print()}><Printer size={16} /> Print receipt</Button>
      </div>
      <Card className="receipt-card">
        <header className="receipt-header">
          <div className="receipt-brand"><span className="brand__mark">S</span><strong>Sahulat<span>.</span></strong></div>
          <span className="receipt-label"><ReceiptText size={15} /> PAYMENT RECEIPT</span>
        </header>
        <div className="receipt-title">
          <div><span>Tracking number</span><h1>{receipt.trackingNumber}</h1></div>
          <BookingStatusBadge status={receipt.status} />
        </div>
        <div className="receipt-rule" />
        <dl className="receipt-details">
          <div><dt>Service</dt><dd>{receipt.service}</dd></div>
          <div><dt>Provider</dt><dd>{receipt.provider || 'Not assigned'}</dd></div>
          <div><dt>Customer</dt><dd>{receipt.customer || '—'}</dd></div>
          <div><dt>Scheduled for</dt><dd>{formatDate(receipt.scheduledAt)}</dd></div>
          <div><dt>Service address</dt><dd>{receipt.address}, {receipt.area}</dd></div>
          <div><dt>Payment status</dt><dd className={`receipt-payment receipt-payment--${receipt.paymentStatus}`}>{receipt.paymentStatus}</dd></div>
          {receipt.paidAt && <div><dt>Paid at</dt><dd>{formatDate(receipt.paidAt)}</dd></div>}
          {receipt.transaction && <div><dt>Transaction reference</dt><dd>{receipt.transaction}</dd></div>}
        </dl>
        <div className="receipt-total">
          <span>Total amount</span>
          <strong>PKR {Number(receipt.amount).toLocaleString('en-PK')}</strong>
        </div>
        <div className="receipt-track-qr">
          <Suspense fallback={<span className="receipt-track-qr__loading">Preparing tracking code…</span>}>
            <QRCodeSVG
              value={trackingUrl}
              size={112}
              level="M"
              fgColor="#0F4C5C"
              bgColor="#FFFFFF"
              title="Track this Sahulat booking"
            />
          </Suspense>
          <span>Scan to track this booking</span>
        </div>
        <footer className="receipt-footer">
          <p>Thank you for choosing Sahulat.</p>
          <span>Everyday help, made easier.</span>
        </footer>
      </Card>
    </main>
  )
}
