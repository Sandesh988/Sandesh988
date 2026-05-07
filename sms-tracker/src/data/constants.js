// Transaction type identifiers — used everywhere for routing, filtering, and styling
export const TRANSACTION_TYPES = {
  CREDIT: 'credit',
  DEBIT:  'debit',
  BILL:   'bill',
  FRAUD:  'fraud',
}

// How many rows to show per page in TransactionTable
export const PAGE_SIZE = 10

// Display label for each type — used in cards, headings, tab titles
export const TYPE_LABELS = {
  credit: 'Credits',
  debit:  'Debits',
  bill:   'Bills',
  fraud:  'Fraud Alerts',
}

// Brand colors — used in charts, badges, and card accents
export const TYPE_COLORS = {
  credit: '#1D9E75',   // teal   — money coming in
  debit:  '#D85A30',   // coral  — money going out
  bill:   '#BA7517',   // amber  — scheduled payments
  fraud:  '#E24B4A',   // red    — flagged transactions
}

// Spending categories — used in SummaryPage charts and mockData
export const CATEGORIES = [
  'Food',
  'Shopping',
  'Utilities',
  'Transport',
  'Entertainment',
  'Healthcare',
  'Suspicious',
  'Other',
]

// Chart period options — used in SummaryPage period selector
export const PERIODS = [
  { label: '1 Month',  value: '1m',  days: 30  },
  { label: '6 Months', value: '6m',  days: 180 },
  { label: '1 Year',   value: '1y',  days: 365 },
]