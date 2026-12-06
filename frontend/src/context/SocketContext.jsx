import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const { user, token, loading: authLoading } = useAuth()
  const [socket, setSocket] = useState(null)
  const [status, setStatus] = useState('disconnected')
  const [toasts, setToasts] = useState([])
  const nextToastId = useRef(0)
  const toastTimers = useRef(new Map())

  const dismissToast = useCallback((toastId) => {
    const timer = toastTimers.current.get(toastId)
    if (timer) clearTimeout(timer)
    toastTimers.current.delete(toastId)
    setToasts((current) => current.filter((toast) => toast.id !== toastId))
  }, [])

  const addToast = useCallback((toast) => {
    const id = `toast-${Date.now()}-${nextToastId.current++}`
    const duration = toast.prominent ? 9000 : 6500
    setToasts((current) => [...current.slice(-3), { ...toast, id }])
    toastTimers.current.set(id, setTimeout(() => dismissToast(id), duration))
  }, [dismissToast])

  useEffect(() => {
    if (authLoading) return undefined
    if (!user || !token) {
      setSocket(null)
      setStatus('disconnected')
      return undefined
    }

    const client = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
    })

    const onConnect = () => setStatus('connected')
    const onDisconnect = () => setStatus('disconnected')
    const onConnectError = () => setStatus('disconnected')
    const onReconnectAttempt = () => setStatus('reconnecting')
    const onReconnect = () => setStatus('connected')
    const onNotification = (notification) => {
      addToast({
        title: 'New notification',
        message: notification.message,
        type: 'notification',
      })
    }
    const onNewBooking = (booking) => {
      addToast({
        title: 'New job request',
        message: `${booking.trackingNumber} · ${booking.service?.name || 'A new service booking'}${booking.area ? ` · ${booking.area}` : ''}`,
        type: 'job',
        prominent: true,
      })
    }

    client.on('connect', onConnect)
    client.on('disconnect', onDisconnect)
    client.on('connect_error', onConnectError)
    client.io.on('reconnect_attempt', onReconnectAttempt)
    client.io.on('reconnect', onReconnect)
    client.on('notification:new', onNotification)
    client.on('booking:new', onNewBooking)

    setSocket(client)
    setStatus('connecting')
    client.connect()

    return () => {
      client.off('connect', onConnect)
      client.off('disconnect', onDisconnect)
      client.off('connect_error', onConnectError)
      client.io.off('reconnect_attempt', onReconnectAttempt)
      client.io.off('reconnect', onReconnect)
      client.off('notification:new', onNotification)
      client.off('booking:new', onNewBooking)
      client.disconnect()
      setSocket(null)
      setStatus('disconnected')
    }
  }, [user, token, authLoading, addToast])

  useEffect(() => () => {
    toastTimers.current.forEach((timer) => clearTimeout(timer))
    toastTimers.current.clear()
  }, [])

  const value = useMemo(() => ({
    socket,
    status,
    connected: status === 'connected',
    toasts,
    dismissToast,
  }), [socket, status, toasts, dismissToast])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) throw new Error('useSocket must be used within SocketProvider')
  return context
}
