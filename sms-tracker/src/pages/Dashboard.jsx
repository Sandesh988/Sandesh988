import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useTransactions } from '../context/TransactionContext'
import { useAccount } from '../context/AccountContext'
import { TRANSACTION_TYPES, TYPE_LABELS, TYPE_COLORS } from '../data/constants'

const TYPE_ICONS = {
  credit: '↑',
  debit:  '↓',
  bill:   '📋',
  fraud:  '⚠',
}

function Dashboard() {
  const navigate = useNavigate()
  const { activeAccount } = useAccount()
  const {
    getCalculatedBalance,
    getSummary,
    loading,
  } = useTransactions()

  const cardTypes = [
    TRANSACTION_TYPES.CREDIT,
    TRANSACTION_TYPES.DEBIT,
    TRANSACTION_TYPES.BILL,
    TRANSACTION_TYPES.FRAUD,
  ]

  // Get live summary from real transactions
  const summary  = getSummary()

  // Calculate real balance from transactions
  const balance  = getCalculatedBalance()

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
      <Navbar />

      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '32px 16px',
      }}>

        {/* Page header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <div>
            <h1 style={{
              fontSize: '22px',
              fontWeight: '600',
              color: '#1a1a2e',
              margin: '0 0 4px',
            }}>
              Dashboard
            </h1>
            <p style={{ fontSize: '14px', color: '#888780', margin: 0 }}>
              {activeAccount
                ? `${activeAccount.bankName} — ${activeAccount.accountNumber}`
                : 'Loading account...'}
            </p>
          </div>

          {/* Live calculated balance */}
          <div style={{
            backgroundColor: balance >= 0 ? '#E1F5EE' : '#FCEBEB',
            border: `1px solid ${balance >= 0 ? '#9FE1CB' : '#F7C1C1'}`,
            borderRadius: '10px',
            padding: '8px 16px',
          }}>
            <p style={{
              fontSize: '12px',
              color: balance >= 0 ? '#0F6E56' : '#A32D2D',
              margin: '0 0 2px',
            }}>
              Calculated Balance
            </p>
            <p style={{
              fontSize: '18px',
              fontWeight: '600',
              color: balance >= 0 ? '#085041' : '#791F1F',
              margin: 0,
            }}>
              {balance >= 0 ? '' : '-'}
              ₹{Math.abs(balance).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Empty state — no transactions yet */}
        {!loading && Object.values(summary).every(s => s.count === 0) && (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e8e8e8',
            padding: '48px',
            textAlign: 'center',
            marginBottom: '24px',
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📭</div>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#1a1a2e',
              margin: '0 0 8px',
            }}>
              No transactions yet
            </h3>
            <p style={{ fontSize: '14px', color: '#888780', margin: '0 0 20px' }}>
              Upload your SMS backup file to see your transactions here.
            </p>
            <button
              onClick={() => navigate('/upload')}
              style={{
                padding: '10px 24px',
                backgroundColor: '#1D9E75',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
              }}
            >
              ↑ Upload SMS File
            </button>
          </div>
        )}

        {/* Four category cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '28px',
        }}>
          {cardTypes.map(type => {
            const { count, total } = summary[type] || { count: 0, total: 0 }
            const color   = TYPE_COLORS[type]
            const isFraud = type === TRANSACTION_TYPES.FRAUD

            return (
              <div
                key={type}
                onClick={() => navigate(`/transactions/${type}`)}
                style={{
                  backgroundColor: '#ffffff',
                  border: `1px solid ${isFraud && count > 0 ? '#F7C1C1' : '#e8e8e8'}`,
                  borderRadius: '12px',
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                {/* Color accent bar */}
                <div style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0,
                  height: '3px',
                  backgroundColor: color,
                  borderRadius: '12px 12px 0 0',
                }} />

                {/* Icon */}
                <div style={{
                  fontSize: '24px',
                  marginBottom: '12px',
                  color: color,
                }}>
                  {TYPE_ICONS[type]}
                </div>

                {/* Label */}
                <p style={{
                  fontSize: '13px',
                  color: '#888780',
                  margin: '0 0 4px',
                  fontWeight: '500',
                }}>
                  {TYPE_LABELS[type]}
                </p>

                {/* Total amount */}
                <p style={{
                  fontSize: '20px',
                  fontWeight: '600',
                  color: isFraud && count > 0 ? '#A32D2D' : '#1a1a2e',
                  margin: '0 0 6px',
                }}>
                  {loading
                    ? '—'
                    : `₹${total.toLocaleString('en-IN')}`
                  }
                </p>

                {/* Count */}
                <p style={{ fontSize: '12px', color: '#888780', margin: 0 }}>
                  {loading
                    ? 'Loading...'
                    : `${count} transaction${count !== 1 ? 's' : ''}`
                  }
                </p>

                {/* Fraud warning */}
                {isFraud && count > 0 && (
                  <div style={{
                    marginTop: '10px',
                    backgroundColor: '#FCEBEB',
                    border: '1px solid #F7C1C1',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '11px',
                    color: '#A32D2D',
                    fontWeight: '500',
                  }}>
                    Needs attention
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Action buttons */}
        <div style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}>
          <button
            onClick={() => navigate('/upload')}
            style={{
              padding: '12px 28px',
              backgroundColor: '#ffffff',
              color: '#1D9E75',
              border: '2px solid #1D9E75',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            ↑ Upload SMS File
          </button>
          <button
            onClick={() => navigate('/summary')}
            style={{
              padding: '12px 28px',
              backgroundColor: '#1D9E75',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            View Summary & Insights →
          </button>
        </div>

      </div>
    </div>
  )
}

export default Dashboard