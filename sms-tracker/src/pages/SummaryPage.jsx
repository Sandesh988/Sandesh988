import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import ChartWidget from '../components/ChartWidget'
import SpendingAlert from '../components/SpendingAlert'
import { useTransactions } from '../context/TransactionContext'
import { PERIODS } from '../data/constants'

function SummaryPage() {
  const navigate                              = useNavigate()
  const { getSpendingByCategory, getByPeriod, loading } = useTransactions()
  const [activePeriod, setActivePeriod]       = useState(PERIODS[0])

  // Recalculate chart data whenever the period changes
  const categorySpending = useMemo(() => {
    return getSpendingByCategory(activePeriod.days)
  }, [activePeriod, getSpendingByCategory])

  // Build data for spending-over-time bar chart
  // Groups transactions by week within the selected period
  const timelineData = useMemo(() => {
    const periodTx = getByPeriod(activePeriod.days)
      .filter(t => t.type !== 'credit') // outgoing only

    if (activePeriod.days <= 30) {
      // Daily grouping for 1 month
      return groupByDay(periodTx, activePeriod.days)
    } else if (activePeriod.days <= 180) {
      // Weekly grouping for 6 months
      return groupByWeek(periodTx, activePeriod.days)
    } else {
      // Monthly grouping for 1 year
      return groupByMonth(periodTx)
    }
  }, [activePeriod, getByPeriod])

  // Compute insight alerts from category data
  const alerts = useMemo(() => {
    return buildAlerts(categorySpending, getByPeriod, activePeriod)
  }, [categorySpending, activePeriod])

  const pieLabels = Object.keys(categorySpending)
  const pieData   = Object.values(categorySpending)
  const totalSpend = pieData.reduce((s, v) => s + v, 0)

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
      <Navbar />

      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '32px 16px',
      }}>

        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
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
              Summary & Insights
            </h1>
            <p style={{ fontSize: '14px', color: '#888780', margin: 0 }}>
              Total spend: ₹{totalSpend.toLocaleString('en-IN')} in the last {activePeriod.label.toLowerCase()}
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              padding: '8px 16px',
              backgroundColor: '#ffffff',
              color: '#5F5E5A',
              border: '1px solid #e8e8e8',
              borderRadius: '8px',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            ← Dashboard
          </button>
        </div>

        {/* Period selector */}
        <div style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '28px',
        }}>
          {PERIODS.map(period => (
            <button
              key={period.value}
              onClick={() => setActivePeriod(period)}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: activePeriod.value === period.value ? '#1D9E75' : '#e8e8e8',
                backgroundColor: activePeriod.value === period.value ? '#1D9E75' : '#ffffff',
                color: activePeriod.value === period.value ? '#ffffff' : '#5F5E5A',
                fontSize: '13px',
                fontWeight: activePeriod.value === period.value ? '500' : '400',
                cursor: 'pointer',
              }}
            >
              {period.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: '#888780', textAlign: 'center', padding: '48px' }}>
            Loading data...
          </p>
        ) : (
          <>
            {/* Alerts */}
            <div style={{ marginBottom: '28px' }}>
              {alerts.map((alert, i) => (
                <SpendingAlert
                  key={i}
                  message={alert.message}
                  severity={alert.severity}
                />
              ))}
            </div>

            {/* Charts grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}>
              {/* Pie chart — spending by category */}
              {pieLabels.length > 0 ? (
                <ChartWidget
                  type="pie"
                  title={`Spending by Category — ${activePeriod.label}`}
                  labels={pieLabels}
                  data={pieData}
                />
              ) : (
                <EmptyChart message="No spending data for this period" />
              )}

              {/* Bar chart — spending over time */}
              {timelineData.labels.length > 0 ? (
                <ChartWidget
                  type="bar"
                  title={`Spending Over Time — ${activePeriod.label}`}
                  labels={timelineData.labels}
                  data={timelineData.data}
                />
              ) : (
                <EmptyChart message="No timeline data for this period" />
              )}
            </div>

            {/* Quick stats row */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '16px',
              marginTop: '24px',
            }}>
              {pieLabels.map((category, i) => (
                <div key={category} style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8e8e8',
                  borderRadius: '10px',
                  padding: '16px',
                }}>
                  <p style={{ fontSize: '12px', color: '#888780', margin: '0 0 4px' }}>
                    {category}
                  </p>
                  <p style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: 0 }}>
                    ₹{pieData[i].toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── Helper functions ─────────────────────────────────────────────────────────

function groupByDay(transactions, days) {
  const result = {}
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    result[key] = 0
  }
  transactions.forEach(t => {
    const key = new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    if (key in result) result[key] += t.amount
  })
  return { labels: Object.keys(result), data: Object.values(result) }
}

function groupByWeek(transactions, days) {
  const weeks = Math.ceil(days / 7)
  const result = {}
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i * 7)
    const key = `Week of ${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
    result[key] = 0
  }
  transactions.forEach(t => {
    const txDate  = new Date(t.date)
    const diffMs  = new Date() - txDate
    const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000))
    const d = new Date()
    d.setDate(d.getDate() - diffWeeks * 7)
    const key = `Week of ${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
    if (key in result) result[key] += t.amount
  })
  return { labels: Object.keys(result), data: Object.values(result) }
}

function groupByMonth(transactions) {
  const result = {}
  for (let i = 11; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const key = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
    result[key] = 0
  }
  transactions.forEach(t => {
    const key = new Date(t.date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
    if (key in result) result[key] += t.amount
  })
  return { labels: Object.keys(result), data: Object.values(result) }
}

function buildAlerts(categorySpending, getByPeriod, period) {
  const alerts = []
  const entries = Object.entries(categorySpending)

  if (entries.length === 0) {
    alerts.push({ message: 'No spending data found for this period.', severity: 'info' })
    return alerts
  }

  // Highest spending category
  const [topCategory, topAmount] = entries.reduce((a, b) => b[1] > a[1] ? b : a)
  alerts.push({
    message: `Highest spending: ${topCategory} at ₹${topAmount.toLocaleString('en-IN')}`,
    severity: topAmount > 10000 ? 'warning' : 'info',
  })

  // Fraud count
  const fraudTx = getByPeriod(period.days).filter(t => t.type === 'fraud')
  if (fraudTx.length > 0) {
    alerts.push({
      message: `${fraudTx.length} fraudulent transaction${fraudTx.length > 1 ? 's' : ''} detected in this period. Contact your bank immediately.`,
      severity: 'danger',
    })
  }

  // High total spend warning
  const total = entries.reduce((s, [, v]) => s + v, 0)
  if (total > 20000) {
    alerts.push({
      message: `Total spend of ₹${total.toLocaleString('en-IN')} in the last ${period.label.toLowerCase()} is above the high-spend threshold.`,
      severity: 'warning',
    })
  } else {
    alerts.push({
      message: `Total spend of ₹${total.toLocaleString('en-IN')} in the last ${period.label.toLowerCase()}.`,
      severity: 'success',
    })
  }

  return alerts
}

function EmptyChart({ message }) {
  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: '12px',
      border: '1px solid #e8e8e8',
      padding: '48px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#888780',
      fontSize: '14px',
    }}>
      {message}
    </div>
  )
}

export default SummaryPage