import { useState, useRef } from 'react'
import { useNavigate }      from 'react-router-dom'
import Navbar               from '../components/Navbar'
import { useTransactions }  from '../context/TransactionContext'
import { useAccount }       from '../context/AccountContext'
import { parseXMLFile }     from '../utils/smsParser'
import { TYPE_COLORS, TYPE_LABELS } from '../data/constants'

// Upload steps
const STEPS = {
  SELECT:   'select',    // waiting for file
  PREVIEW:  'preview',   // showing parsed transactions
  SAVING:   'saving',    // posting to backend
  DONE:     'done',      // success screen
  ERROR:    'error',     // something went wrong
}

function UploadPage() {
  const navigate                       = useNavigate()
  const { uploadTransactions }         = useTransactions()
  const { activeAccount, activeAccountId } = useAccount()

  const [step,         setStep]         = useState(STEPS.SELECT)
  const [parsed,       setParsed]       = useState(null)   // { transactions[], skipped, total }
  const [selected,     setSelected]     = useState([])     // which transactions user wants to save
  const [errorMessage, setErrorMessage] = useState('')
  const [savedCount,   setSavedCount]   = useState(0)
  const [isDragging,   setIsDragging]   = useState(false)
  const fileInputRef                   = useRef(null)

  // ── File handling ──────────────────────────────────────

  function handleFileSelect(e) {
    const file = e.target.files[0]
    if (file) processFile(file)
  }

  function handleDrop(e) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  function handleDragOver(e) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave() {
    setIsDragging(false)
  }

  function processFile(file) {
    // Validate file type
    if (!file.name.endsWith('.xml')) {
      setErrorMessage('Please upload a valid .xml file from SMS Backup & Restore.')
      setStep(STEPS.ERROR)
      return
    }

    // Validate file size — 50MB max
    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage('File is too large. Maximum size is 50MB.')
      setStep(STEPS.ERROR)
      return
    }

    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const xmlString = e.target.result
        const result    = parseXMLFile(xmlString, activeAccountId)

        if (result.transactions.length === 0) {
          setErrorMessage(
            `No bank transactions found. ${result.total} SMS scanned, ${result.skipped} skipped. ` +
            'Make sure your backup contains SMS from supported banks.'
          )
          setStep(STEPS.ERROR)
          return
        }

        setParsed(result)
        // Select all transactions by default
        setSelected(result.transactions.map((_, i) => i))
        setStep(STEPS.PREVIEW)
      } catch (err) {
        setErrorMessage(err.message)
        setStep(STEPS.ERROR)
      }
    }

    reader.onerror = () => {
      setErrorMessage('Failed to read the file. Please try again.')
      setStep(STEPS.ERROR)
    }

    reader.readAsText(file)
  }

  // ── Selection handling ────────────────────────────────

  function toggleSelect(index) {
    setSelected(prev =>
      prev.includes(index)
        ? prev.filter(i => i !== index)
        : [...prev, index]
    )
  }

  function selectAll() {
    setSelected(parsed.transactions.map((_, i) => i))
  }

  function deselectAll() {
    setSelected([])
  }

  // ── Save to backend ───────────────────────────────────

  async function handleSave() {
    if (selected.length === 0) return

    setStep(STEPS.SAVING)

    const toSave = selected.map(i => parsed.transactions[i])
    const result = await uploadTransactions(toSave)

    if (result.success) {
      setSavedCount(result.count)
      setStep(STEPS.DONE)
    } else {
      setErrorMessage(result.message || 'Failed to save transactions.')
      setStep(STEPS.ERROR)
    }
  }

  function resetUpload() {
    setStep(STEPS.SELECT)
    setParsed(null)
    setSelected([])
    setErrorMessage('')
    setSavedCount(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Render ────────────────────────────────────────────

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f6fa' }}>
      <Navbar />

      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '32px 16px',
      }}>

        {/* Page header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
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
              Upload SMS Backup
            </h1>
            <p style={{ fontSize: '14px', color: '#888780', margin: 0 }}>
              Upload your XML file from SMS Backup &amp; Restore app
              {activeAccount && ` — importing to ${activeAccount.bankName}`}
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            style={secondaryButtonStyle}
          >
            ← Dashboard
          </button>
        </div>

        {/* ── STEP: SELECT FILE ── */}
        {step === STEPS.SELECT && (
          <SelectStep
            isDragging={isDragging}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onBrowse={() => fileInputRef.current?.click()}
            fileInputRef={fileInputRef}
            onFileSelect={handleFileSelect}
          />
        )}

        {/* ── STEP: PREVIEW ── */}
        {step === STEPS.PREVIEW && parsed && (
          <PreviewStep
            parsed={parsed}
            selected={selected}
            onToggle={toggleSelect}
            onSelectAll={selectAll}
            onDeselectAll={deselectAll}
            onSave={handleSave}
            onCancel={resetUpload}
          />
        )}

        {/* ── STEP: SAVING ── */}
        {step === STEPS.SAVING && (
          <div style={centeredCardStyle}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>⏳</div>
            <h2 style={cardHeadingStyle}>Saving transactions...</h2>
            <p style={cardSubStyle}>
              Please wait while we save your transactions.
            </p>
          </div>
        )}

        {/* ── STEP: DONE ── */}
        {step === STEPS.DONE && (
          <div style={centeredCardStyle}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>✅</div>
            <h2 style={cardHeadingStyle}>
              {savedCount} transaction{savedCount !== 1 ? 's' : ''} saved!
            </h2>
            <p style={cardSubStyle}>
              Your transactions have been saved and are ready to view.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
              <button onClick={resetUpload} style={secondaryButtonStyle}>
                Upload Another File
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                style={primaryButtonStyle}
              >
                View Dashboard →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP: ERROR ── */}
        {step === STEPS.ERROR && (
          <div style={{ ...centeredCardStyle, borderColor: '#F7C1C1' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>⚠</div>
            <h2 style={{ ...cardHeadingStyle, color: '#A32D2D' }}>
              Upload failed
            </h2>
            <p style={{ ...cardSubStyle, color: '#791F1F' }}>
              {errorMessage}
            </p>
            <button
              onClick={resetUpload}
              style={{ ...primaryButtonStyle, marginTop: '24px' }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* How to get the XML file — shown only on select step */}
        {step === STEPS.SELECT && <HowToGuide />}

      </div>
    </div>
  )
}

// ── Sub components ────────────────────────────────────────────────────────────

function SelectStep({
  isDragging, onDrop, onDragOver, onDragLeave,
  onBrowse, fileInputRef, onFileSelect,
}) {
  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      style={{
        border: `2px dashed ${isDragging ? '#1D9E75' : '#e8e8e8'}`,
        borderRadius: '16px',
        backgroundColor: isDragging ? '#E1F5EE' : '#ffffff',
        padding: '60px 32px',
        textAlign: 'center',
        transition: 'all 0.2s',
        cursor: 'pointer',
        marginBottom: '24px',
      }}
      onClick={onBrowse}
    >
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>📂</div>
      <h2 style={{
        fontSize: '18px',
        fontWeight: '600',
        color: '#1a1a2e',
        margin: '0 0 8px',
      }}>
        Drop your XML file here
      </h2>
      <p style={{ fontSize: '14px', color: '#888780', margin: '0 0 20px' }}>
        or click to browse your files
      </p>
      <div style={{
        display: 'inline-block',
        padding: '10px 24px',
        backgroundColor: '#1D9E75',
        color: '#ffffff',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: '500',
      }}>
        Browse File
      </div>
      <p style={{ fontSize: '12px', color: '#B4B2A9', marginTop: '16px' }}>
        Supports .xml files from SMS Backup &amp; Restore — max 50MB
      </p>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xml"
        onChange={onFileSelect}
        style={{ display: 'none' }}
        onClick={e => e.stopPropagation()}
      />
    </div>
  )
}

function PreviewStep({
  parsed, selected, onToggle,
  onSelectAll, onDeselectAll, onSave, onCancel,
}) {
  return (
    <div>

      {/* Stats bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '12px',
        marginBottom: '20px',
      }}>
        <StatCard label="Total SMS scanned" value={parsed.total} color="#378ADD" />
        <StatCard label="Bank SMS found"     value={parsed.transactions.length} color="#1D9E75" />
        <StatCard label="Skipped"            value={parsed.skipped} color="#888780" />
        <StatCard label="Selected to save"   value={selected.length} color="#BA7517" />
      </div>

      {/* Type breakdown */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '20px',
        flexWrap: 'wrap',
      }}>
        {['credit', 'debit', 'bill', 'fraud'].map(type => {
          const count = parsed.transactions.filter(t => t.type === type).length
          if (count === 0) return null
          return (
            <div key={type} style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: TYPE_COLORS[type] + '20',
              border: `1px solid ${TYPE_COLORS[type]}40`,
              fontSize: '13px',
              color: TYPE_COLORS[type],
              fontWeight: '500',
            }}>
              {TYPE_LABELS[type]}: {count}
            </div>
          )
        })}
      </div>

      {/* Action bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        flexWrap: 'wrap',
        gap: '10px',
      }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onSelectAll}   style={smallButtonStyle}>Select All</button>
          <button onClick={onDeselectAll} style={smallButtonStyle}>Deselect All</button>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={onCancel} style={secondaryButtonStyle}>
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={selected.length === 0}
            style={{
              ...primaryButtonStyle,
              opacity: selected.length === 0 ? 0.5 : 1,
              cursor:  selected.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Save {selected.length} Transaction{selected.length !== 1 ? 's' : ''} →
          </button>
        </div>
      </div>

      {/* Preview table */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e8e8e8',
        overflow: 'hidden',
      }}>
        <div style={{ overflowX: 'auto', maxHeight: '500px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f8f9fb', zIndex: 1 }}>
              <tr>
                <th style={thStyle}>✓</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Merchant</th>
                <th style={thStyle}>Category</th>
                <th style={thStyle}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {parsed.transactions.map((tx, i) => {
                const isSelected  = selected.includes(i)
                const isFraud     = tx.type === 'fraud'
                return (
                  <tr
                    key={i}
                    onClick={() => onToggle(i)}
                    style={{
                      cursor:          'pointer',
                      backgroundColor: isFraud
                        ? '#FCEBEB'
                        : isSelected ? '#F5FEFA' : '#ffffff',
                      borderBottom:    '1px solid #f0f0f0',
                      opacity:         isSelected ? 1 : 0.5,
                    }}
                  >
                    {/* Checkbox */}
                    <td style={tdStyle}>
                      <div style={{
                        width:        '18px',
                        height:       '18px',
                        borderRadius: '4px',
                        border:       `2px solid ${isSelected ? '#1D9E75' : '#e8e8e8'}`,
                        backgroundColor: isSelected ? '#1D9E75' : '#ffffff',
                        display:      'flex',
                        alignItems:   'center',
                        justifyContent: 'center',
                        color:        '#ffffff',
                        fontSize:     '11px',
                        flexShrink:   0,
                      }}>
                        {isSelected ? '✓' : ''}
                      </div>
                    </td>

                    {/* Type badge */}
                    <td style={tdStyle}>
                      <span style={{
                        padding:         '2px 8px',
                        borderRadius:    '10px',
                        fontSize:        '11px',
                        fontWeight:      '500',
                        backgroundColor: TYPE_COLORS[tx.type] + '20',
                        color:           TYPE_COLORS[tx.type],
                        whiteSpace:      'nowrap',
                      }}>
                        {TYPE_LABELS[tx.type]}
                      </span>
                    </td>

                    {/* Date */}
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: '#888780' }}>
                      {new Date(tx.date).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </td>

                    {/* Merchant */}
                    <td style={{ ...tdStyle, fontWeight: '500', color: '#1a1a2e' }}>
                      {tx.merchant}
                    </td>

                    {/* Category */}
                    <td style={tdStyle}>
                      <span style={{
                        backgroundColor: '#f5f6fa',
                        padding:         '2px 8px',
                        borderRadius:    '10px',
                        fontSize:        '11px',
                        color:           '#5F5E5A',
                      }}>
                        {tx.category}
                      </span>
                    </td>

                    {/* Amount */}
                    <td style={{
                      ...tdStyle,
                      fontWeight: '600',
                      color: tx.type === 'credit' ? '#0F6E56' : '#993C1D',
                      whiteSpace: 'nowrap',
                    }}>
                      {tx.type === 'credit' ? '+' : '-'}
                      ₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

function StatCard({ label, value, color }) {
  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius:    '10px',
      padding:         '14px 16px',
      border:          '1px solid #e8e8e8',
    }}>
      <p style={{ fontSize: '12px', color: '#888780', margin: '0 0 4px' }}>
        {label}
      </p>
      <p style={{ fontSize: '22px', fontWeight: '700', color, margin: 0 }}>
        {value}
      </p>
    </div>
  )
}

function HowToGuide() {
  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius:    '12px',
      border:          '1px solid #e8e8e8',
      padding:         '24px',
      marginTop:       '24px',
    }}>
      <h3 style={{
        fontSize:     '15px',
        fontWeight:   '600',
        color:        '#1a1a2e',
        margin:       '0 0 16px',
      }}>
        How to get your SMS backup file
      </h3>

      {[
        {
          step: '1',
          title: 'Install the app',
          desc:  'Download "SMS Backup & Restore" from the Google Play Store on your Android phone.',
        },
        {
          step: '2',
          title: 'Create a backup',
          desc:  'Open the app → tap "Back Up Now" → wait for it to finish.',
        },
        {
          step: '3',
          title: 'Find the XML file',
          desc:  'The backup saves to your phone storage under "SMSBackupRestore" folder as an .xml file.',
        },
        {
          step: '4',
          title: 'Transfer to your computer',
          desc:  'Send it via WhatsApp, Google Drive, USB cable, or email to yourself.',
        },
        {
          step: '5',
          title: 'Upload here',
          desc:  'Drop the .xml file into the upload box above. We parse it entirely in your browser — your SMS data never leaves your device.',
        },
      ].map(item => (
        <div key={item.step} style={{
          display:       'flex',
          gap:           '14px',
          marginBottom:  '14px',
          alignItems:    'flex-start',
        }}>
          <div style={{
            width:           '28px',
            height:          '28px',
            borderRadius:    '50%',
            backgroundColor: '#E1F5EE',
            color:           '#0F6E56',
            fontWeight:      '600',
            fontSize:        '13px',
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            flexShrink:      0,
          }}>
            {item.step}
          </div>
          <div>
            <p style={{ fontSize: '14px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 2px' }}>
              {item.title}
            </p>
            <p style={{ fontSize: '13px', color: '#888780', margin: 0 }}>
              {item.desc}
            </p>
          </div>
        </div>
      ))}

      <div style={{
        backgroundColor: '#E1F5EE',
        border:          '1px solid #9FE1CB',
        borderRadius:    '8px',
        padding:         '10px 14px',
        marginTop:       '8px',
        fontSize:        '13px',
        color:           '#085041',
      }}>
        🔒 Privacy: Your SMS content is parsed entirely inside your browser.
        Only structured data like amount, merchant, and date is sent to our servers.
        Raw SMS text is never uploaded.
      </div>
    </div>
  )
}

// ── Styles ────────────────────────────────────────────────────────────────────

const primaryButtonStyle = {
  padding:         '10px 20px',
  backgroundColor: '#1D9E75',
  color:           '#ffffff',
  border:          'none',
  borderRadius:    '8px',
  fontSize:        '14px',
  fontWeight:      '500',
  cursor:          'pointer',
}

const secondaryButtonStyle = {
  padding:         '10px 16px',
  backgroundColor: '#ffffff',
  color:           '#5F5E5A',
  border:          '1px solid #e8e8e8',
  borderRadius:    '8px',
  fontSize:        '13px',
  cursor:          'pointer',
}

const smallButtonStyle = {
  padding:         '6px 12px',
  backgroundColor: '#f5f6fa',
  color:           '#5F5E5A',
  border:          '1px solid #e8e8e8',
  borderRadius:    '6px',
  fontSize:        '12px',
  cursor:          'pointer',
}

const centeredCardStyle = {
  backgroundColor: '#ffffff',
  borderRadius:    '16px',
  border:          '1px solid #e8e8e8',
  padding:         '60px 32px',
  textAlign:       'center',
}

const cardHeadingStyle = {
  fontSize:   '20px',
  fontWeight: '600',
  color:      '#1a1a2e',
  margin:     '0 0 8px',
}

const cardSubStyle = {
  fontSize: '14px',
  color:    '#888780',
  margin:   0,
}

const thStyle = {
  textAlign:       'left',
  padding:         '12px 14px',
  color:           '#5F5E5A',
  fontWeight:      '500',
  fontSize:        '12px',
  borderBottom:    '1px solid #e8e8e8',
  whiteSpace:      'nowrap',
}

const tdStyle = {
  padding:      '11px 14px',
  verticalAlign: 'middle',
}

export default UploadPage