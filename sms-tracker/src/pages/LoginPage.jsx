import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { registerUser } from '../utils/api'

function LoginPage() {
  const navigate      = useNavigate()
  const { login }     = useAuth()
  const [mode, setMode]               = useState('login')  // 'login' | 'register'
  const [name, setName]               = useState('')
  const [emailOrPhone, setEmailOrPhone] = useState('')
  const [phone, setPhone]             = useState('')
  const [password, setPassword]       = useState('')
  const [error, setError]             = useState('')
  const [loading, setLoading]         = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!emailOrPhone.trim() || !password.trim()) {
      setError('All fields are required.')
      return
    }

    if (mode === 'register' && !name.trim()) {
      setError('Name is required.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'register') {
        await registerUser({
          name,
          email: emailOrPhone,
          phone,
          password,
        })
      }

      const success = await login(emailOrPhone, password)
      if (success) {
        navigate('/dashboard')
      } else {
        setError('Invalid credentials. Please try again.')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f6fa',
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '40px',
        width: '100%',
        maxWidth: '400px',
        border: '1px solid #e8e8e8',
        boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
      }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontSize: '36px', marginBottom: '8px' }}>💬</div>
          <h1 style={{
            fontSize: '22px',
            fontWeight: '600',
            color: '#1a1a2e',
            margin: '0 0 6px',
          }}>
            SMS Tracker
          </h1>
          <p style={{ fontSize: '14px', color: '#888780', margin: 0 }}>
            {mode === 'login' ? 'Sign in to your account' : 'Create a new account'}
          </p>
        </div>

        {/* Mode toggle */}
        <div style={{
          display: 'flex',
          backgroundColor: '#f5f6fa',
          borderRadius: '8px',
          padding: '4px',
          marginBottom: '24px',
        }}>
          {['login', 'register'].map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); setError('') }}
              style={{
                flex: 1,
                padding: '8px',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
                backgroundColor: mode === m ? '#ffffff' : 'transparent',
                color: mode === m ? '#1a1a2e' : '#888780',
                boxShadow: mode === m ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div style={{
            backgroundColor: '#FCEBEB',
            border: '1px solid #F7C1C1',
            borderRadius: '8px',
            padding: '10px 14px',
            marginBottom: '16px',
            fontSize: '14px',
            color: '#A32D2D',
          }}>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text"
                placeholder="Ravi Kumar"
                value={name}
                onChange={e => setName(e.target.value)}
                style={inputStyle}
              />
            </div>
          )}

          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>
              {mode === 'register' ? 'Email' : 'Email or Phone'}
            </label>
            <input
              type="text"
              placeholder={mode === 'register' ? 'you@example.com' : 'you@example.com or 9876543210'}
              value={emailOrPhone}
              onChange={e => setEmailOrPhone(e.target.value)}
              style={inputStyle}
            />
          </div>

          {mode === 'register' && (
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Phone (optional)</label>
              <input
                type="text"
                placeholder="9876543210"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                style={inputStyle}
                maxLength={10}
              />
            </div>
          )}

          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Password</label>
            <input
              type="password"
              placeholder="Min 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: loading ? '#9FE1CB' : '#1D9E75',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '500',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading
              ? 'Please wait...'
              : mode === 'login' ? 'Sign In' : 'Create Account'
            }
          </button>
        </form>

      </div>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: '500',
  color: '#444441',
  marginBottom: '6px',
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  border: '1px solid #e8e8e8',
  borderRadius: '8px',
  fontSize: '14px',
  outline: 'none',
  backgroundColor: '#fafafa',
  color: '#1a1a2e',
  boxSizing: 'border-box',
}

export default LoginPage