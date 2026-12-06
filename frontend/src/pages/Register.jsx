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

export default function Register() {
  const { register: createAccount, user } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { role: 'customer' } })

  if (user) return <Navigate to={getDashboardPath(user.role)} replace />

  const onSubmit = async (values) => {
    setServerError('')
    setSubmitting(true)
    try {
      const { user: newUser } = await createAccount(values)
      navigate(getDashboardPath(newUser.role), { replace: true })
    } catch (error) {
      setServerError(error.response?.data?.message || 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <div className="auth-aside auth-aside--register">
          <Link className="auth-back" to="/"><ArrowLeft size={16} /> Back to Sahulat</Link>
          <div className="auth-aside__content">
            <span className="auth-aside__kicker">A BETTER WAY TO GET THINGS DONE</span>
            <h1>Start with a little <em>ease.</em></h1>
            <p>Create an account and find the everyday help you need.</p>
          </div>
          <span className="auth-aside__footer">Good help should feel close to home.</span>
        </div>
        <section className="auth-main">
          <Card className="auth-card">
            <div className="auth-card__heading">
              <span className="auth-card__eyebrow">GET STARTED</span>
              <h2>Create account</h2>
              <p>Join Sahulat as a customer or service provider.</p>
            </div>
            {serverError && <div className="form-alert" role="alert">{serverError}</div>}
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input
                label="Full name"
                id="name"
                autoComplete="name"
                placeholder="Your name"
                error={errors.name?.message}
                {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } })}
              />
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                error={errors.password?.message}
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                })}
              />
              <div className="field">
                <label className="field__label" htmlFor="role">I want to join as</label>
                <select className="field__input field__select" id="role" {...register('role', { required: 'Choose an account type' })}>
                  <option value="customer">Customer</option>
                  <option value="provider">Service provider</option>
                </select>
                {errors.role && <p className="field__error">{errors.role.message}</p>}
              </div>
              <Button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? <><Spinner /> Creating account…</> : <>Create account <ArrowRight size={17} /></>}
              </Button>
            </form>
            <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
          </Card>
        </section>
      </div>
    </main>
  )
}
