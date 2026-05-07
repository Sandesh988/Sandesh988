import { useState, useMemo } from 'react'
import FraudBadge from './FraudBadge'
import { PAGE_SIZE } from '../data/constants'

// Formats a number as Indian Rupees  e.g. 2500 → ₹2,500
function formatAmount(amount) {
  return `₹${amount.toLocaleString('en-IN')}`
}

// Formats ISO date string  e.g. '2026-04-02' → '02 Apr 2026'
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// Props:
//   transactions — array of transaction objects to display
//   isLoading    — boolean, shows skeleton rows while data loads
function TransactionTable({ transactions = [], isLoading = false }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  // Filter transactions by merchant name (case-insensitive)
  // useMemo so filtering only re-runs when transactions or query changes
  const filtered = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    if (!query) return transactions
    return transactions.filter(t =>
      t.merchant.toLowerCase().includes(query) ||
      t.category.toLowerCase().includes(query)
    )
  }, [transactions, searchQuery])

  // Pagination calculations
  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const startIndex  = (currentPage - 1) * PAGE_SIZE
  const endIndex    = startIndex + PAGE_SIZE
  const currentRows = filtered.slice(startIndex, endIndex)

  // Reset to page 1 whenever the search query changes
  function handleSearch(e) {
    setSearchQuery(e.target.value)
    setCurrentPage(1)
  }

  function goToPage(page) {
    if (page < 1 || page > totalPages) return
    setCurrentPage(page)
  }

  // Build page number buttons  e.g. [1, 2, 3, '...', 8]
  function getPageNumbers() {
    const pages = []
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - 1 && i <= currentPage + 1)
      ) {
        pages.push(i)
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...')
      }
    }
    return pages
  }

  // ── Styles ──────────────────────────────────────────────
  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '14px',
  }

  const thStyle = {
    textAlign: 'left',
    padding: '12px 16px',
    backgroundColor: '#f8f9fb',
    color: '#5F5E5A',
    fontWeight: '500',
    fontSize: '13px',
    borderBottom: '1px solid #e8e8e8',
    whiteSpace: 'nowrap',
  }

  const tdStyle = {
    padding: '12px 16px',
    borderBottom: '1px solid #f0f0f0',
    color: '#1a1a2e',
    verticalAlign: 'middle',
  }

  const fraudRowStyle = {
    backgroundColor: '#FCEBEB',
  }

  // ── Loading skeleton ─────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{ padding: '16px' }}>
        {[...Array(5)].map((_, i) => (
          <div key={i} style={{
            height: '44px',
            backgroundColor: '#f0f0f0',
            borderRadius: '6px',
            marginBottom: '8px',
            animation: 'pulse 1.5s infinite',
          }} />
        ))}
      </div>
    )
  }

  // ── Empty state ──────────────────────────────────────────
  if (!isLoading && filtered.length === 0) {
    return (
      <div>
        <SearchBar value={searchQuery} onChange={handleSearch} />
        <div style={{
          textAlign: 'center',
          padding: '48px 16px',
          color: '#888780',
        }}>
          <p style={{ fontSize: '32px', marginBottom: '8px' }}>📭</p>
          <p style={{ fontSize: '15px' }}>
            {searchQuery ? 'No transactions match your search.' : 'No transactions found.'}
          </p>
        </div>
      </div>
    )
  }

  // ── Main table ───────────────────────────────────────────
  return (
    <div>
      <SearchBar value={searchQuery} onChange={handleSearch} />

      {/* Result count */}
      <p style={{
        fontSize: '13px',
        color: '#888780',
        margin: '0 0 12px',
      }}>
        Showing {startIndex + 1}–{Math.min(endIndex, filtered.length)} of {filtered.length} transactions
      </p>

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Date</th>
              <th style={thStyle}>Merchant</th>
              <th style={thStyle}>Category</th>
              <th style={thStyle}>Amount</th>
              <th style={thStyle}>Account</th>
              <th style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {currentRows.map(transaction => (
              <tr
                key={transaction.id}
                style={transaction.type === 'fraud' ? fraudRowStyle : {}}
              >
                <td style={tdStyle}>{formatDate(transaction.date)}</td>
                <td style={tdStyle}>{transaction.merchant}</td>
                <td style={tdStyle}>
                  <span style={{
                    backgroundColor: '#f5f6fa',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#5F5E5A',
                  }}>
                    {transaction.category}
                  </span>
                </td>
                <td style={{
                  ...tdStyle,
                  fontWeight: '500',
                  color: transaction.type === 'credit' ? '#0F6E56' : '#993C1D',
                }}>
                  {transaction.type === 'credit' ? '+' : '-'}
                  {formatAmount(transaction.amount)}
                </td>
                <td style={{ ...tdStyle, color: '#888780', fontSize: '13px' }}>
                  #{transaction.accountId}
                </td>
                <td style={tdStyle}>
                  {transaction.type === 'fraud' && <FraudBadge />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          marginTop: '20px',
          flexWrap: 'wrap',
        }}>
          {/* Previous button */}
          <PageButton
            label="← Prev"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
          />

          {/* Page number buttons */}
          {getPageNumbers().map((page, i) =>
            page === '...'
              ? <span key={`dots-${i}`} style={{ padding: '0 4px', color: '#888780' }}>…</span>
              : <PageButton
                  key={page}
                  label={page}
                  onClick={() => goToPage(page)}
                  active={page === currentPage}
                />
          )}

          {/* Next button */}
          <PageButton
            label="Next →"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          />
        </div>
      )}
    </div>
  )
}

// ── Sub-components ───────────────────────────────────────────────────────────

function SearchBar({ value, onChange }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <input
        type="text"
        placeholder="Search by merchant or category..."
        value={value}
        onChange={onChange}
        style={{
          width: '100%',
          padding: '10px 14px',
          border: '1px solid #e8e8e8',
          borderRadius: '8px',
          fontSize: '14px',
          outline: 'none',
          backgroundColor: '#fafafa',
          boxSizing: 'border-box',
        }}
      />
    </div>
  )
}

function PageButton({ label, onClick, disabled = false, active = false }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '6px 12px',
        border: '1px solid',
        borderColor: active ? '#1D9E75' : '#e8e8e8',
        borderRadius: '6px',
        backgroundColor: active ? '#1D9E75' : disabled ? '#f8f9fb' : '#ffffff',
        color: active ? '#ffffff' : disabled ? '#B4B2A9' : '#1a1a2e',
        fontSize: '13px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontWeight: active ? '500' : '400',
        minWidth: '36px',
      }}
    >
      {label}
    </button>
  )
}

export default TransactionTable