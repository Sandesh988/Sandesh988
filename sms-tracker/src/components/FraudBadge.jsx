// Small red pill badge shown on fraud transactions
// Used inside TransactionTable on every fraud row
function FraudBadge() {
  return (
    <span style={{
      backgroundColor: '#FCEBEB',
      color: '#A32D2D',
      border: '1px solid #F7C1C1',
      borderRadius: '12px',
      padding: '2px 10px',
      fontSize: '12px',
      fontWeight: '500',
      whiteSpace: 'nowrap',
    }}>
      ⚠ Fraud
    </span>
  )
}

export default FraudBadge