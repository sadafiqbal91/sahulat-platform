import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ArrowUpRight, FileText, Save, UploadCloud } from 'lucide-react'
import api from '../api/axios'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Spinner from '../components/Spinner'
import VerificationBadge from '../components/VerificationBadge'
import AssignedJobs from '../components/AssignedJobs'
import { getDocumentUrl } from '../utils/provider'

const categories = ['home', 'health', 'tutoring', 'bills']
const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']
const maxFileSize = 5 * 1024 * 1024

export default function ProviderDashboard() {
  const [profile, setProfile] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [documents, setDocuments] = useState([])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    let active = true
    async function loadProfile() {
      try {
        const { data } = await api.get('/api/providers/me')
        if (active) {
          setProfile(data.profile)
          reset({
            category: data.profile.category,
            bio: data.profile.bio || '',
            area: data.profile.area || '',
          })
        }
      } catch (error) {
        if (active) setProfileError(error.response?.data?.message || 'Could not load your provider profile.')
      } finally {
        if (active) setPageLoading(false)
      }
    }
    loadProfile()
    return () => { active = false }
  }, [reset])

  const saveProfile = async (values) => {
    setSaving(true)
    setFeedback('')
    setProfileError('')
    try {
      const { data } = await api.put('/api/providers/me', values)
      setProfile(data.profile)
      setFeedback('Your provider profile has been saved.')
    } catch (error) {
      setProfileError(error.response?.data?.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const selectDocuments = (event) => {
    setUploadError('')
    setFeedback('')
    const selected = Array.from(event.target.files || [])
    if (selected.length > 3) {
      setUploadError('Choose no more than 3 documents at a time.')
      setDocuments([])
      event.target.value = ''
      return
    }
    const invalid = selected.find((file) => !allowedTypes.includes(file.type) || file.size > maxFileSize)
    if (invalid) {
      setUploadError(`${invalid.name}: choose a PDF, JPG, or PNG file no larger than 5 MB.`)
      setDocuments([])
      event.target.value = ''
      return
    }
    setDocuments(selected)
  }

  const uploadDocuments = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!documents.length) {
      setUploadError('Choose at least one PDF, JPG, or PNG document.')
      return
    }
    const formData = new FormData()
    documents.forEach((file) => formData.append('documents', file))
    setUploading(true)
    setUploadError('')
    setFeedback('')
    try {
      const { data } = await api.post('/api/providers/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setProfile(data.profile)
      setDocuments([])
      form.reset()
      setFeedback('Your documents were uploaded successfully.')
    } catch (error) {
      setUploadError(error.response?.data?.message || 'Could not upload your documents.')
    } finally {
      setUploading(false)
    }
  }

  if (pageLoading) {
    return <main className="dashboard-page container"><Spinner label="Loading provider profile" fullPage /></main>
  }

  return (
    <main className="dashboard-page container">
      <div className="dashboard-topline">
        <span>SAHULAT WORKSPACE</span>
        <span className="role-badge">Provider</span>
      </div>
      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-greeting">Your provider workspace</p>
          <h1>Build trust. Get discovered.</h1>
          <p className="dashboard-subtitle">Keep your information up to date and submit documents for review.</p>
        </div>
        <div className="dashboard-status">
          <span className="dashboard-status__label">APPLICATION STATUS</span>
          <VerificationBadge status={profile?.verificationStatus} />
        </div>
      </section>

      {profileError && <div className="form-alert provider-alert" role="alert">{profileError}</div>}
      {feedback && <div className="form-success provider-alert" role="status">{feedback}</div>}

      {profile && (
        <div className="provider-workspace">
          <Card className="provider-panel">
            <div className="provider-panel__heading">
              <span className="provider-panel__icon"><Save size={19} /></span>
              <div><h2>Your profile</h2><p>These details help customers find the right provider.</p></div>
            </div>
            <form className="provider-form" onSubmit={handleSubmit(saveProfile)} noValidate>
              <div className="field">
                <label className="field__label" htmlFor="provider-category">Service category</label>
                <select
                  className="field__input field__select"
                  id="provider-category"
                  {...register('category', { required: 'Choose a category' })}
                >
                  {categories.map((category) => <option value={category} key={category}>{category[0].toUpperCase() + category.slice(1)}</option>)}
                </select>
                {errors.category && <p className="field__error">{errors.category.message}</p>}
              </div>
              <Input
                label="Area"
                id="provider-area"
                placeholder="e.g. Gulberg, Lahore"
                error={errors.area?.message}
                {...register('area', { required: 'Area is required' })}
              />
              <div className="field">
                <label className="field__label" htmlFor="provider-bio">About your services</label>
                <textarea
                  className="field__input field__textarea"
                  id="provider-bio"
                  rows="4"
                  placeholder="Share your experience and the services you offer"
                  {...register('bio', { maxLength: { value: 500, message: 'Keep your description under 500 characters' } })}
                />
                {errors.bio && <p className="field__error">{errors.bio.message}</p>}
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? <><Spinner /> Saving…</> : <>Save profile <ArrowUpRight size={16} /></>}
              </Button>
            </form>
          </Card>

          <Card className="provider-panel">
            <div className="provider-panel__heading">
              <span className="provider-panel__icon provider-panel__icon--amber"><UploadCloud size={19} /></span>
              <div><h2>Verification documents</h2><p>Upload up to 3 PDF, JPG, or PNG files (5 MB max each).</p></div>
            </div>
            {profile.verificationStatus === 'rejected' && profile.rejectionReason && (
              <div className="rejection-note"><strong>Review note</strong><p>{profile.rejectionReason}</p><span>Uploading new documents will resubmit your application.</span></div>
            )}
            <form className="document-form" onSubmit={uploadDocuments}>
              <label className="upload-dropzone" htmlFor="provider-documents">
                <UploadCloud size={22} />
                <strong>Choose your documents</strong>
                <span>PDF, JPG or PNG · up to 5 MB each</span>
                <input
                  id="provider-documents"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  multiple
                  onChange={selectDocuments}
                />
              </label>
              {documents.length > 0 && (
                <ul className="selected-files">
                  {documents.map((file) => <li key={`${file.name}-${file.lastModified}`}><FileText size={15} /> <span>{file.name}</span></li>)}
                </ul>
              )}
              {uploadError && <div className="form-alert" role="alert">{uploadError}</div>}
              <Button type="submit" disabled={uploading || !documents.length}>
                {uploading ? <><Spinner /> Uploading…</> : <>Upload documents <ArrowUpRight size={16} /></>}
              </Button>
            </form>
            <div className="uploaded-documents">
              <h3>Uploaded documents <span>{profile.documents?.length || 0}</span></h3>
              {profile.documents?.length ? (
                <ul className="document-list">
                  {profile.documents.map((document, index) => (
                    <li key={`${document.url}-${index}`}>
                      <FileText size={16} />
                      <a href={getDocumentUrl(document.url)} target="_blank" rel="noreferrer">
                        {document.originalName}
                      </a>
                      <ArrowUpRight size={14} className="document-list__arrow" />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="provider-empty">No documents uploaded yet.</p>
              )}
            </div>
          </Card>
        </div>
      )}
      <AssignedJobs />
    </main>
  )
}
