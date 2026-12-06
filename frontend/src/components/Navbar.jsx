import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Bell, Check, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import api from '../api/axios'
import { getDashboardPath } from './ProtectedRoute'
import Button from './Button'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { socket, connected } = useSocket()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationError, setNotificationError] = useState('')
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const notificationIds = useRef(new Set())
  const navigate = useNavigate()

  const closeMenu = () => setMenuOpen(false)
  const handleLogout = () => {
    logout()
    closeMenu()
    setNotificationOpen(false)
    navigate('/')
  }

  useEffect(() => {
    if (!user) {
      setNotifications([])
      setUnreadCount(0)
      setNotificationError('')
      notificationIds.current = new Set()
      return undefined
    }

    let active = true
    notificationIds.current = new Set()
    const loadNotifications = async () => {
      setNotificationsLoading(true)
      setNotificationError('')
      try {
        const { data } = await api.get('/api/notifications')
        if (!active) return
        const fetched = data.notifications || []
        notificationIds.current = new Set(fetched.map((item) => String(item._id)))
        setNotifications(fetched)
        setUnreadCount(data.unreadCount || 0)
      } catch (error) {
        if (active) setNotificationError(error.response?.data?.message || 'Could not load notifications.')
      } finally {
        if (active) setNotificationsLoading(false)
      }
    }
    const receiveNotification = (notification) => {
      const id = notification?._id ? String(notification._id) : ''
      if (id && notificationIds.current.has(id)) return
      if (id) notificationIds.current.add(id)
      setNotifications((current) => [notification, ...current].slice(0, 30))
      if (!notification.isRead) setUnreadCount((count) => count + 1)
    }

    loadNotifications()
    if (socket) {
      socket.on('notification:new', receiveNotification)
      socket.on('connect', loadNotifications)
    }
    return () => {
      active = false
      if (socket) {
        socket.off('notification:new', receiveNotification)
        socket.off('connect', loadNotifications)
      }
    }
  }, [user, socket])

  const markRead = async (notification) => {
    if (notification.isRead) return
    try {
      await api.patch(`/api/notifications/${notification._id}/read`)
      setNotifications((current) => current.map((item) => (
        item._id === notification._id ? { ...item, isRead: true } : item
      )))
      setUnreadCount((count) => Math.max(0, count - 1))
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not mark this notification as read.')
    }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/api/notifications/read-all')
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
      setNotificationError('')
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not mark notifications as read.')
    }
  }

  const openNotification = async (notification) => {
    if (!notification.isRead) await markRead(notification)
    setNotificationOpen(false)
    closeMenu()
    const bookingId = notification.booking?._id || notification.booking
    if (bookingId) navigate(`/bookings/${bookingId}`)
  }

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Main navigation">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Sahulat home">
          <span className="brand__mark">S</span>
          <span>Sahulat<span className="brand__dot">.</span></span>
        </Link>

        <button
          className="nav__toggle"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <div className={`nav__content${menuOpen ? ' nav__content--open' : ''}`}>
          <div className="nav__links">
            <NavLink to="/" onClick={closeMenu} end>Home</NavLink>
            <NavLink to="/providers" onClick={closeMenu}>Providers</NavLink>
            <NavLink to="/track" onClick={closeMenu}>Track a booking</NavLink>
            {user && (
              <NavLink to={getDashboardPath(user.role)} onClick={closeMenu}>
                Dashboard
              </NavLink>
            )}
          </div>
          <div className="nav__actions">
            {user ? (
              <>
                <span className={`nav-live${connected ? ' nav-live--connected' : ''}`} title={connected ? 'Live updates connected' : 'Live updates disconnected'}>
                  <span className="nav-live__dot" />
                  {connected ? 'Live' : 'Offline'}
                </span>
                <div className="notification-menu">
                  <button
                    className="notification-trigger"
                    type="button"
                    aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                    aria-expanded={notificationOpen}
                    onClick={() => setNotificationOpen((open) => !open)}
                  >
                    <Bell size={19} />
                    {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
                  </button>
                  {notificationOpen && (
                    <section className="notification-panel" aria-label="Notifications">
                      <div className="notification-panel__header">
                        <div><strong>Notifications</strong><span>{unreadCount} unread</span></div>
                        <button type="button" onClick={markAllRead} disabled={!unreadCount}>Mark all read</button>
                      </div>
                      {notificationError && <p className="notification-panel__error" role="alert">{notificationError}</p>}
                      {notificationsLoading && notifications.length === 0 ? (
                        <div className="notification-panel__state">Loading notifications…</div>
                      ) : notifications.length === 0 ? (
                        <div className="notification-panel__state">You're all caught up.</div>
                      ) : (
                        <div className="notification-list">
                          {notifications.map((notification) => (
                            <div className={`notification-item${notification.isRead ? '' : ' notification-item--unread'}`} key={notification._id}>
                              <button className="notification-item__open" type="button" onClick={() => openNotification(notification)}>
                                <span>{notification.message}</span>
                                <time dateTime={notification.createdAt}>
                                  {new Date(notification.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                                </time>
                              </button>
                              {!notification.isRead && (
                                <button
                                  className="notification-item__read"
                                  type="button"
                                  aria-label="Mark as read"
                                  title="Mark as read"
                                  onClick={() => markRead(notification)}
                                ><Check size={15} /></button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </div>
                <span className="nav__welcome">Hi, {user.name}</span>
                <Button variant="outline" onClick={handleLogout}>Log out</Button>
              </>
            ) : (
              <>
                <Link className="nav__login" to="/login" onClick={closeMenu}>Log in</Link>
                <Button onClick={() => { closeMenu(); navigate('/register') }}>Get started</Button>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}
