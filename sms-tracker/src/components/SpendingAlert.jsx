const SEVERITY_STYLES = {
  info: {
    background: '#E6F1FB',
    border: '#B5D4F4',
    color: '#0C447C',
    icon: 'ℹ',
  },
  warning: {
    background: '#FAEEDA',
    border: '#FAC775',
    color: '#633806',
    icon: '⚠',
  },
  danger: {
    background: '#FCEBEB',
    border: '#F7C1C1',
    color: '#791F1F',
    icon: '✕',
  },
  success: {
    background: '#EAF3DE',
    border: '#C0DD97',
    color: '#27500A',
    icon: '✓',
  },
}

function SpendingAlert({ message, severity = 'info' }) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.info

  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '10px',
      backgroundColor: style.background,
      border: `1px solid ${style.border}`,
      borderRadius: '8px',
      padding: '12px 16px',
      marginBottom: '10px',
    }}>
      <span style={{
        fontSize: '16px',
        color: style.color,
        fontWeight: '500',
        flexShrink: 0,
      }}>
        {style.icon}
      </span>
      <p style={{
        margin: 0,
        fontSize: '14px',
        color: style.color,
        lineHeight: '1.5',
      }}>
        {message}
      </p>
    </div>
  )
}

export default SpendingAlert