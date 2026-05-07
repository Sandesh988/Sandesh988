import { createContext, useContext, useState, useEffect } from 'react'
import { loginUser, getMe } from '../utils/api'

const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [token,   setToken]   = useState(null)
  const [loading, setLoading] = useState(true)

  // On app load check if a token exists in localStorage
  // If it does, verify it is still valid by calling /auth/me
  useEffect(() => {
    const savedToken = localStorage.getItem('sms_tracker_token')
    if (savedToken) {
      getMe(savedToken)
        .then(data => {
          setUser(data.user)
          setToken(savedToken)
        })
        .catch(() => {
          // Token expired or invalid — clear it
          localStorage.removeItem('sms_tracker_token')
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  async function login(emailOrPhone, password) {
    try {
      const data = await loginUser({ emailOrPhone, password })
      setUser(data.user)
      setToken(data.token)
      // Persist token so user stays logged in on page refresh
      localStorage.setItem('sms_tracker_token', data.token)
      return true
    } catch (err) {
      console.error('Login failed:', err.message)
      return false
    }
  }

  function logout() {
    setUser(null)
    setToken(null)
    localStorage.removeItem('sms_tracker_token')
  }

  const value = {
    user,
    token,
    loading,
    isLoggedIn: !!user,
    login,
    logout,
  }

  // Show nothing while checking saved token
  // Prevents flash of login page on refresh
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f6fa',
        fontSize: '14px',
        color: '#888780',
      }}>
        Loading...
      </div>
    )
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}