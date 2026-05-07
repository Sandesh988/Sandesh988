import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { fetchTransactions, postTransactions } from '../utils/api'
import { useAuth }    from './AuthContext'
import { useAccount } from './AccountContext'

const TransactionContext = createContext(null)

export function useTransactions() {
  return useContext(TransactionContext)
}

export function TransactionProvider({ children }) {
  const { token }           = useAuth()
  const { activeAccountId } = useAccount()

  const [transactions, setTransactions] = useState([])
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState(null)

  // useCallback so loadTransactions reference is stable
  // and doesn't cause infinite re-renders in useEffect
  const loadTransactions = useCallback(async () => {
    if (!activeAccountId || !token) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTransactions(activeAccountId, token)
      setTransactions(data.data)
    } catch (err) {
      console.error('Failed to load transactions:', err.message)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [activeAccountId, token])

  // Reload whenever active account or token changes
  useEffect(() => {
    loadTransactions()
  }, [loadTransactions])

  // Upload parsed SMS transactions to backend
  async function uploadTransactions(parsedTransactions) {
    setLoading(true)
    try {
      const data = await postTransactions(parsedTransactions, token)
      await loadTransactions()
      return { success: true, count: data.count }
    } catch (err) {
      console.error('Failed to upload transactions:', err.message)
      return { success: false, message: err.message }
    } finally {
      setLoading(false)
    }
  }

  // Returns transactions of a specific type
  function getByType(type) {
    return transactions.filter(t => t.type === type)
  }

  // Returns total amount for a specific type
  function getTotalByType(type) {
    return getByType(type).reduce((sum, t) => sum + t.amount, 0)
  }

  // Returns transactions within last N days
  function getByPeriod(days) {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    return transactions.filter(t => new Date(t.date) >= cutoff)
  }

  // Returns spending grouped by category for a period
  function getSpendingByCategory(days) {
    const periodTx = getByPeriod(days)
    return periodTx.reduce((acc, t) => {
      if (t.type === 'credit') return acc
      acc[t.category] = (acc[t.category] || 0) + t.amount
      return acc
    }, {})
  }

  // Calculates real available balance from transactions
  // Credits add to balance, debits/bills/fraud subtract
  function getCalculatedBalance() {
    return transactions.reduce((balance, t) => {
      if (t.type === 'credit') return balance + t.amount
      return balance - t.amount
    }, 0)
  }

  // Returns a summary of counts and totals per type
  // Used by dashboard cards
  function getSummary() {
    const types = ['credit', 'debit', 'bill', 'fraud']
    return types.reduce((acc, type) => {
      const txList = getByType(type)
      acc[type] = {
        count: txList.length,
        total: txList.reduce((s, t) => s + t.amount, 0),
      }
      return acc
    }, {})
  }

  const value = {
    transactions,
    loading,
    error,
    getByType,
    getTotalByType,
    getByPeriod,
    getSpendingByCategory,
    getCalculatedBalance,
    getSummary,
    loadTransactions,
    uploadTransactions,
  }

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  )
}