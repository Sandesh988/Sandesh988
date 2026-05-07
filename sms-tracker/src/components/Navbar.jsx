import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAccount } from '../context/AccountContext'

function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const { accounts, activeAccountId, activeAccount, switchAccount } = useAccount()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  // Highlight the nav link that matches the current route
  function isActive(path) {
    return location.pathname.startsWith(path)
  }

  const navLinkStyle = (path) => ({
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '14px',
    cursor: 'pointer',
    border: 'none',
    backgroundColor: isActive(path) ? '#E1F5EE' : 'transparent',
    color: isActive(path) ? '#0F6E56' : '#5F5E5A',
    fontWeight: isActive(path) ? '500' : '400',
  })

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      height: '60px',
      backgroundColor: '#ffffff',
      borderBottom: '1px solid #e8e8e8',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      flexWrap: 'wrap',
      gap: '8px',
    }}>

      {/* Left — logo */}
      <div
        onClick={() => navigate('/dashboard')}
        style={{
          fontWeight: '600',
          fontSize: '16px',
          color: '#1D9E75',
          cursor: 'pointer',
          letterSpacing: '-0.3px',
        }}
      >
        💬 SMS Tracker
      </div>

      {/* Center — nav links */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <button
          style={navLinkStyle('/dashboard')}
          onClick={() => navigate('/dashboard')}
        >
          Dashboard
        </button>
        <button
          style={navLinkStyle('/upload')}
          onClick={() => navigate('/upload')}
        >
          Upload
        </button>
        <button
          style={navLinkStyle('/summary')}
          onClick={() => navigate('/summary')}
        >
          Summary
        </button>
      </div>

      {/* Right — account switcher + logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>

        {/* Account dropdown */}
        <select
          value={activeAccountId}
          onChange={e => switchAccount(Number(e.target.value))}
          style={{
            padding: '6px 10px',
            border: '1px solid #e8e8e8',
            borderRadius: '8px',
            fontSize: '13px',
            backgroundColor: '#fafafa',
            color: '#1a1a2e',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          {accounts.map(account => (
            <option key={account.id} value={account.id}>
              {account.bankName} — {account.accountNumber}
            </option>
          ))}
        </select>

        {/* Add account button */}
        <button
          onClick={() => navigate('/accounts/add')}
          style={{
            padding: '6px 12px',
            border: '1px solid #e8e8e8',
            borderRadius: '8px',
            fontSize: '13px',
            backgroundColor: '#ffffff',
            color: '#5F5E5A',
            cursor: 'pointer',
          }}
        >
          + Add
        </button>

        {/* User name + logout */}
        <span style={{ fontSize: '13px', color: '#888780' }}>
          {user?.name}
        </span>
        <button
          onClick={handleLogout}
          style={{
            padding: '6px 12px',
            border: '1px solid #F7C1C1',
            borderRadius: '8px',
            fontSize: '13px',
            backgroundColor: '#FCEBEB',
            color: '#A32D2D',
            cursor: 'pointer',
          }}
        >
          Logout
        </button>

      </div>
    </nav>
  )
}

export default Navbar