import { useEffect, useState } from 'react'
import { ArrowRight, HeartPulse, House, ReceiptText, GraduationCap, ShieldCheck, Sparkles, Wrench, Stethoscope, BookOpen, CreditCard } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import SkeletonList from '../components/SkeletonList'

const categories = [
  { title: 'Home Services', description: 'Trusted help for the things that make a house a home.', icon: House, color: 'teal' },
  { title: 'Health', description: 'Book care and appointments with confidence.', icon: HeartPulse, color: 'amber' },
  { title: 'Tutoring', description: 'Find patient, skilled support for every learner.', icon: GraduationCap, color: 'blue' },
  { title: 'Bills', description: 'Get everyday bill assistance, all in one place.', icon: ReceiptText, color: 'green' },
]

const serviceIcons = {
  home: Wrench,
  health: Stethoscope,
  tutoring: BookOpen,
  bills: CreditCard,
}

export default function Home() {
  const [services, setServices] = useState([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')

  useEffect(() => {
    let active = true
    async function loadServices() {
      try {
        const { data } = await api.get('/api/services')
        if (active) setServices(data.services)
      } catch (error) {
        if (active) setServicesError(error.response?.data?.message || 'Services could not be loaded right now.')
      } finally {
        if (active) setServicesLoading(false)
      }
    }
    loadServices()
    return () => { active = false }
  }, [])

  return (
    <main>
      <section className="hero container">
        <div className="hero__copy">
          <div className="eyebrow"><Sparkles size={15} /> Everyday services, made easier</div>
          <h1>Good help should feel <span>close to home.</span></h1>
          <p className="hero__text">
            From home repairs to health appointments, find reliable local services without the runaround.
          </p>
          <div className="hero__actions">
            <Link to="/register"><Button>Get started <ArrowRight size={17} /></Button></Link>
            <Link to="/login"><Button variant="outline">Log in</Button></Link>
          </div>
          <div className="hero__trust"><ShieldCheck size={17} /> A simpler way to get things done</div>
        </div>
        <div className="hero__visual" aria-hidden="true">
          <div className="hero__orb hero__orb--one" />
          <div className="hero__orb hero__orb--two" />
          <div className="hero-note">
            <span className="hero-note__icon"><House size={21} /></span>
            <div><strong>Help, when you need it.</strong><span>Local services in one place</span></div>
            <span className="hero-note__check"><ShieldCheck size={18} /></span>
          </div>
          <div className="hero-stamp"><span>SAHULAT</span><strong>Simple<br />by design.</strong></div>
        </div>
      </section>

      <section className="categories-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">One place for everyday needs</div>
              <h2>How can we help?</h2>
            </div>
            <p>Discover services for your home, your health, and everything in between.</p>
          </div>
          <div className="category-grid">
            {categories.map(({ title, description, icon: Icon, color }) => (
              <Card className="category-card" key={title}>
                <span className={`category-card__icon category-card__icon--${color}`}><Icon size={22} strokeWidth={1.8} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="category-card__arrow" aria-hidden="true"><ArrowRight size={18} /></span>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="services-section container">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Available on Sahulat</div>
            <h2>Services</h2>
          </div>
          <p>Explore services currently offered by our marketplace.</p>
        </div>
        {servicesLoading ? (
          <SkeletonList className="services-grid" itemClass="service-card" count={3} />
        ) : servicesError ? (
          <div className="form-alert" role="alert">{servicesError}</div>
        ) : services.length === 0 ? (
          <Card className="services-empty"><p>No services are available yet. Please check back soon.</p></Card>
        ) : (
          <div className="services-grid">
            {services.map((service) => {
              const Icon = serviceIcons[service.category] || House
              return (
                <Card className="service-card" key={service._id}>
                  <span className={`category-card__icon category-card__icon--${service.category === 'health' ? 'amber' : service.category === 'tutoring' ? 'blue' : service.category === 'bills' ? 'green' : 'teal'}`}>
                    <Icon size={20} />
                  </span>
                  <span className="service-card__category">{service.category}</span>
                  <h3>{service.name}</h3>
                  <p>{service.description || 'A trusted service available through Sahulat.'}</p>
                  <strong className="service-card__price">From PKR {Number(service.basePrice).toLocaleString('en-PK')}</strong>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <section className="home-bottom container">
        <p>Made for real life, right here in Pakistan.</p>
        <span>Local support. Straightforward service.</span>
      </section>
    </main>
  )
}
