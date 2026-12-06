import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from '../components/ProtectedRoute'

export default function AdminRegister() {
  const { register: createAccount, user } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()

  if (user) return <Navigate to={getDashboardPath(user.role)} replace />

  const onSubmit = async (values) => {
    setServerError('')
    setSubmitting(true)
    try {
      const { user: newUser } = await createAccount(values, true)
      navigate(getDashboardPath(newUser.role), { replace: true })
    } catch (error) {
      setServerError(error.response?.data?.message || 'Unable to register this admin account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <div className="auth-aside auth-aside--admin">
          <Link className="auth-back" to="/login"><ArrowLeft size={16} /> Back to log in</Link>
          <div className="auth-aside__content">
            <span className="auth-aside__kicker">SAHULAT ADMINISTRATION</span>
            <h1>Keep good service <em>moving.</em></h1>
            <p>Admin access is available only with a valid invitation.</p>
          </div>
          <span className="auth-aside__footer">A little more ease, for everyone.</span>
        </div>
        <section className="auth-main">
          <Card className="auth-card">
            <div className="auth-card__heading">
              <span className="auth-card__eyebrow">INVITED ADMINS</span>
              <h2>Admin registration</h2>
              <p>Enter your invitation code and account details.</p>
            </div>
            {serverError && <div className="form-alert" role="alert">{serverError}</div>}
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input label="Full name" id="name" autoComplete="name" placeholder="Your name" error={errors.name?.message}
                {...register('name', { required: 'Name is required' })} />
              <Input label="Email address" id="email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
                })} />
              <Input label="Password" id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" error={errors.password?.message}
                {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
              <Input label="Invitation code" id="inviteCode" type="password" autoComplete="off" placeholder="Enter your admin invite code" error={errors.inviteCode?.message}
                {...register('inviteCode', { required: 'Invitation code is required' })} />
              <Button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? <><Spinner /> Registering…</> : <>Register admin <ArrowRight size={17} /></>}
              </Button>
            </form>
            <p className="auth-switch">Have an account? <Link to="/login">Log in</Link></p>
          </Card>
        </section>
      </div>
    </main>
  )
}
