import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from '../components/ProtectedRoute'

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()

  if (user) return <Navigate to={getDashboardPath(user.role)} replace />

  const onSubmit = async (values) => {
    setServerError('')
    setSubmitting(true)
    try {
      const { user: loggedInUser } = await login(values)
      const redirectTo = location.state?.from?.pathname
      navigate(redirectTo || getDashboardPath(loggedInUser.role), { replace: true })
    } catch (error) {
      setServerError(error.response?.data?.message || 'Unable to log in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <div className="auth-aside">
          <Link className="auth-back" to="/"><ArrowLeft size={16} /> Back to Sahulat</Link>
          <div className="auth-aside__content">
            <span className="auth-aside__kicker">WELCOME BACK</span>
            <h1>Good to have you <em>back.</em></h1>
            <p>Your local services are just a moment away.</p>
          </div>
          <span className="auth-aside__footer">Sahulat — simple by design.</span>
        </div>
        <section className="auth-main">
          <Card className="auth-card">
            <div className="auth-card__heading">
              <span className="auth-card__eyebrow">YOUR ACCOUNT</span>
              <h2>Log in</h2>
              <p>Enter your details to continue.</p>
            </div>
            {serverError && <div className="form-alert" role="alert">{serverError}</div>}
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input
                label="Email address"
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
                })}
              />
              <Input
                label="Password"
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                error={errors.password?.message}
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                })}
              />
              <Button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? <><Spinner /> Logging in…</> : <>Log in <ArrowRight size={17} /></>}
              </Button>
            </form>
            <p className="auth-switch">New to Sahulat? <Link to="/register">Create an account</Link></p>
            <p className="auth-switch auth-switch--admin"><Link to="/admin/register">Register an admin account</Link></p>
          </Card>
        </section>
      </div>
    </main>
  )
}
