import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAccount } from '../context/AccountContext'
import Navbar from '../components/Navbar'

function AddAccountPage() {
  const navigate       = useNavigate()
  const { addAccount } = useAccount()

  const [bankName, setBankName]           = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [error, setError]                 = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!bankName.trim()) {
      setError('Please enter the bank name.')
      return
    }
    if (!accountNumber.trim()) {
      setError('Please enter the account number.')
      return
    }

    addAccount({ bankName, accountNumber })
    navigate('/dashboard')
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
      <Navbar />

      <div style={{
        maxWidth: '480px',
        margin: '48px auto',
        padding: '0 16px',
      }}>
        <div style={cardStyle}>

          <h2 style={headingStyle}>Add New Account</h2>
          <p style={{ fontSize: '14px', color: '#888780', marginBottom: '28px' }}>
            Link another bank account to track its transactions.
          </p>

          {error && (
            <div style={errorBoxStyle}>{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>Bank Name</label>
              <input
                type="text"
                placeholder="e.g. SBI, Axis Bank"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: '28px' }}>
              <label style={labelStyle}>Account Number (last 4 digits)</label>
              <input
                type="text"
                placeholder="e.g. 1234"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                style={inputStyle}
                maxLength={4}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                style={cancelButtonStyle}
              >
                Cancel
              </button>
              <button type="submit" style={submitButtonStyle}>
                Add Account
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}

// ── Shared styles ────────────────────────────────────────
const cardStyle = {
  backgroundColor: '#ffffff',
  borderRadius: '16px',
  padding: '32px',
  border: '1px solid #e8e8e8',
}

const headingStyle = {
  fontSize: '20px',
  fontWeight: '600',
  color: '#1a1a2e',
  margin: '0 0 8px',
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

const errorBoxStyle = {
  backgroundColor: '#FCEBEB',
  border: '1px solid #F7C1C1',
  borderRadius: '8px',
  padding: '10px 14px',
  marginBottom: '20px',
  fontSize: '14px',
  color: '#A32D2D',
}

const submitButtonStyle = {
  flex: 1,
  padding: '11px',
  backgroundColor: '#1D9E75',
  color: '#ffffff',
  border: 'none',
  borderRadius: '8px',
  fontSize: '14px',
  fontWeight: '500',
  cursor: 'pointer',
}

const cancelButtonStyle = {
  flex: 1,
  padding: '11px',
  backgroundColor: '#ffffff',
  color: '#5F5E5A',
  border: '1px solid #e8e8e8',
  borderRadius: '8px',
  fontSize: '14px',
  cursor: 'pointer',
}

export default AddAccountPage