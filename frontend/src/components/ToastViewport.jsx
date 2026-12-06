import { Bell, BriefcaseBusiness, X } from 'lucide-react'
import { useSocket } from '../context/SocketContext'

export default function ToastViewport() {
  const { toasts, dismissToast } = useSocket()

  return (
    <div className="toast-viewport" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => {
        const Icon = toast.type === 'job' ? BriefcaseBusiness : Bell
        return (
          <div
            className={`live-toast${toast.prominent ? ' live-toast--prominent' : ''}`}
            role="status"
            key={toast.id}
          >
            <span className="live-toast__icon"><Icon size={17} /></span>
            <div className="live-toast__copy">
              <strong>{toast.title}</strong>
              <span>{toast.message}</span>
            </div>
            <button type="button" aria-label="Dismiss notification" onClick={() => dismissToast(toast.id)}>
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
