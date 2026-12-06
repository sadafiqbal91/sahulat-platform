import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)
const TOKEN_KEY = 'sahulat_token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(true)

  const saveSession = useCallback((response) => {
    const nextToken = response.token
    localStorage.setItem(TOKEN_KEY, nextToken)
    setToken(nextToken)
    setUser(response.user)
    return response
  }, [])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        const { data } = await api.get('/api/auth/me')
        if (active) setUser(data.user)
      } catch {
        localStorage.removeItem(TOKEN_KEY)
        if (active) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [token])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/api/auth/login', credentials)
    return saveSession(data)
  }, [saveSession])

  const register = useCallback(async (values, isAdmin = false) => {
    const endpoint = isAdmin ? '/api/auth/register-admin' : '/api/auth/register'
    const { data } = await api.post(endpoint, values)
    return saveSession(data)
  }, [saveSession])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
