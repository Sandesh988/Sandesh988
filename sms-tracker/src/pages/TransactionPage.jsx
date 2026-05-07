import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import TransactionTable from '../components/TransactionTable'
import { useTransactions } from '../context/TransactionContext'
import { TYPE_LABELS, TYPE_COLORS } from '../data/constants'

function TransactionPage() {
  const { type }     = useParams()
  const navigate     = useNavigate()
  const { getByType, loading } = useTransactions()

  const validTypes = ['credit', 'debit', 'bill', 'fraud']
  if (!validTypes.includes(type)) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
        <Navbar />
        <div style={{ padding: '48px', textAlign: 'center', color: '#888780' }}>
          <p>Unknown transaction type: <strong>{type}</strong></p>
          <button onClick={() => navigate('/dashboard')} style={backButtonStyle}>
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const transactions = getByType(type)
  const label        = TYPE_LABELS[type]
  const color        = TYPE_COLORS[type]

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
      <Navbar />

      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '32px 16px',
      }}>

        {/* Header row */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: color,
              flexShrink: 0,
            }} />
            <h1 style={{
              fontSize: '22px',
              fontWeight: '600',
              color: '#1a1a2e',
              margin: 0,
            }}>
              {label}
            </h1>
            {!loading && (
              <span style={{
                backgroundColor: '#f5f6fa',
                border: '1px solid #e8e8e8',
                borderRadius: '10px',
                padding: '2px 10px',
                fontSize: '13px',
                color: '#5F5E5A',
              }}>
                {transactions.length}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => navigate('/dashboard')}
              style={backButtonStyle}
            >
              ← Dashboard
            </button>
            <button
              onClick={() => navigate('/summary')}
              style={summaryButtonStyle}
            >
              View Summary →
            </button>
          </div>
        </div>

        {/* Fraud warning banner */}
        {type === 'fraud' && transactions.length > 0 && (
          <div style={{
            backgroundColor: '#FCEBEB',
            border: '1px solid #F7C1C1',
            borderRadius: '10px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <span style={{ fontSize: '18px' }}>⚠</span>
            <p style={{ margin: 0, fontSize: '14px', color: '#791F1F' }}>
              <strong>{transactions.length} suspicious transaction{transactions.length !== 1 ? 's' : ''}</strong> detected.
              Review each entry carefully and contact your bank if you do not recognise a charge.
            </p>
          </div>
        )}

        {/* Table card */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e8e8e8',
          padding: '24px',
        }}>
          <TransactionTable
            transactions={transactions}
            isLoading={loading}
          />
        </div>

      </div>
    </div>
  )
}

const backButtonStyle = {
  padding: '8px 16px',
  backgroundColor: '#ffffff',
  color: '#5F5E5A',
  border: '1px solid #e8e8e8',
  borderRadius: '8px',
  fontSize: '13px',
  cursor: 'pointer',
}

const summaryButtonStyle = {
  padding: '8px 16px',
  backgroundColor: '#1D9E75',
  color: '#ffffff',
  border: 'none',
  borderRadius: '8px',
  fontSize: '13px',
  fontWeight: '500',
  cursor: 'pointer',
}

export default TransactionPage