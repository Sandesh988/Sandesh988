import { createContext, useContext, useState, useEffect } from 'react'
import { fetchAccounts, createAccount } from '../utils/api'
import { useAuth } from './AuthContext'

const AccountContext = createContext(null)

export function useAccount() {
  return useContext(AccountContext)
}

export function AccountProvider({ children }) {
  const { token, isLoggedIn }                         = useAuth()
  const [accounts,        setAccounts]        = useState([])
  const [activeAccountId, setActiveAccountId] = useState(null)
  const [loading,         setLoading]         = useState(false)

  // Fetch accounts whenever user logs in
  useEffect(() => {
    if (!isLoggedIn || !token) return
    loadAccounts()
  }, [isLoggedIn, token])

  async function loadAccounts() {
    setLoading(true)
    try {
      const data = await fetchAccounts(token)
      setAccounts(data.data)
      // Set first account as active by default
      if (data.data.length > 0 && !activeAccountId) {
        setActiveAccountId(data.data[0]._id)
      }
    } catch (err) {
      console.error('Failed to load accounts:', err.message)
    } finally {
      setLoading(false)
    }
  }

  function switchAccount(id) {
    setActiveAccountId(id)
  }

  async function addAccount(accountInfo) {
    try {
      const data = await createAccount(accountInfo, token)
      setAccounts(prev => [...prev, data.data])
      setActiveAccountId(data.data._id)
      return { success: true }
    } catch (err) {
      console.error('Failed to add account:', err.message)
      return { success: false, message: err.message }
    }
  }

  const activeAccount = accounts.find(a => a._id === activeAccountId)

  const value = {
    accounts,
    activeAccountId,
    activeAccount,
    loading,
    switchAccount,
    addAccount,
    loadAccounts,
  }

  return (
    <AccountContext.Provider value={value}>
      {children}
    </AccountContext.Provider>
  )
}