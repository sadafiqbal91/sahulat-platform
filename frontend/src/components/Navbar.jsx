import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from './ProtectedRoute'
import Button from './Button'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  const closeMenu = () => setMenuOpen(false)
  const handleLogout = () => {
    logout()
    closeMenu()
    navigate('/')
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
            {user && (
              <NavLink to={getDashboardPath(user.role)} onClick={closeMenu}>
                Dashboard
              </NavLink>
            )}
          </div>
          <div className="nav__actions">
            {user ? (
              <>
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
