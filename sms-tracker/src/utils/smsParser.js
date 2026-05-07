// ── SMS Parser ───────────────────────────────────────────────────────────────
// Parses raw bank SMS strings into structured transaction objects.
// Called on the client only — raw SMS text is never sent to the server.
//
// Supported formats:
//   "Your A/c XX1234 debited Rs.2500 at Swiggy on 02-Apr-26"
//   "INR 5000.00 credited to your account XX4521 by Employer Payroll"
//   "Bill payment of Rs.1499 to Airtel Postpaid from XX4521 on 05-Apr-26"
//   "Alert: Suspicious txn of Rs.800 on your card XX9983"

import { TRANSACTION_TYPES } from '../data/constants'

// ── Keyword maps ─────────────────────────────────────────────────────────────

const DEBIT_KEYWORDS  = ['debited', 'debit', 'withdrawn', 'spent', 'paid', 'payment of', 'purchase']
const CREDIT_KEYWORDS = ['credited', 'credit', 'received', 'deposited', 'added']
const BILL_KEYWORDS   = ['bill payment', 'bill pay', 'recharge', 'subscription', 'emi due', 'utility']
const FRAUD_KEYWORDS  = ['suspicious', 'unrecognised', 'unauthorized', 'fraud', 'alert', 'blocked', 'unusual']

const CATEGORY_MAP = {
  // Food
  swiggy: 'Food', zomato: 'Food', 'uber eats': 'Food', bigbasket: 'Food',
  blinkit: 'Food', dunzo: 'Food', zepto: 'Food',
  // Shopping
  amazon: 'Shopping', flipkart: 'Shopping', myntra: 'Shopping',
  meesho: 'Shopping', nykaa: 'Shopping', ajio: 'Shopping', croma: 'Shopping',
  // Transport
  ola: 'Transport', uber: 'Transport', rapido: 'Transport',
  irctc: 'Transport', redbus: 'Transport', yulu: 'Transport',
  // Entertainment
  netflix: 'Entertainment', spotify: 'Entertainment', hotstar: 'Entertainment',
  'amazon prime': 'Entertainment', 'bookmyshow': 'Entertainment', youtube: 'Entertainment',
  // Utilities
  airtel: 'Utilities', jio: 'Utilities', bsnl: 'Utilities', bescom: 'Utilities',
  tata: 'Utilities', vodafone: 'Utilities', 'vi ': 'Utilities',
  // Healthcare
  'apollo pharmacy': 'Healthcare', medplus: 'Healthcare', practo: 'Healthcare',
  pharmeasy: 'Healthcare',
}

// ── Main parser function ──────────────────────────────────────────────────────

/**
 * parseSMS(rawSMS, accountId)
 *
 * @param {string} rawSMS    - The raw SMS string from the user's phone
 * @param {number} accountId - The account ID to attach to the transaction
 * @returns {object|null}    - A structured transaction object or null if unparseable
 *
 * Returned object shape matches the backend JSON schema exactly:
 * { accountId, type, amount, merchant, date, category }
 */
export function parseSMS(rawSMS, accountId = 1) {
  if (!rawSMS || typeof rawSMS !== 'string') return null

  const sms   = rawSMS.toLowerCase().trim()
  const upper = rawSMS.trim()

  // 1. Detect transaction type
  const type = detectType(sms)
  if (!type) return null  // not a financial SMS — skip it

  // 2. Extract amount
  const amount = extractAmount(upper)
  if (!amount) return null  // can't parse a transaction without an amount

  // 3. Extract merchant name
  const merchant = extractMerchant(upper, sms)

  // 4. Extract date (fallback to today)
  const date = extractDate(upper)

  // 5. Infer spending category from merchant name
  const category = inferCategory(merchant, type)

  return {
    accountId,
    type,
    amount,
    merchant,
    date,
    category,
  }
}

/**
 * parseMultipleSMS(smsArray, accountId)
 * Convenience function to parse an array of raw SMS strings at once.
 * Filters out nulls (unparseable messages).
 */
export function parseMultipleSMS(smsArray, accountId = 1) {
  return smsArray
    .map(sms => parseSMS(sms, accountId))
    .filter(Boolean)
}

// ── Helper: detect transaction type ─────────────────────────────────────────

function detectType(sms) {
  // Check fraud first — takes priority over debit/credit
  if (FRAUD_KEYWORDS.some(k => sms.includes(k))) return TRANSACTION_TYPES.FRAUD

  // Check bill keywords
  if (BILL_KEYWORDS.some(k => sms.includes(k)))  return TRANSACTION_TYPES.BILL

  // Check credit keywords
  if (CREDIT_KEYWORDS.some(k => sms.includes(k))) return TRANSACTION_TYPES.CREDIT

  // Check debit keywords
  if (DEBIT_KEYWORDS.some(k => sms.includes(k)))  return TRANSACTION_TYPES.DEBIT

  return null
}

// ── Helper: extract amount ───────────────────────────────────────────────────

function extractAmount(sms) {
  // Matches patterns like:
  //   Rs.2500   Rs 2,500   INR 2500.00   ₹2,500   2500.00 INR
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹)/i,
  ]

  for (const pattern of patterns) {
    const match = sms.match(pattern)
    if (match) {
      // Remove commas and parse as float, then round to integer
      return Math.round(parseFloat(match[1].replace(/,/g, '')))
    }
  }

  return null
}

// ── Helper: extract merchant name ───────────────────────────────────────────

function extractMerchant(original, sms) {
  // Try "at <Merchant>" pattern first  e.g. "debited at Swiggy"
  const atMatch = original.match(/\bat\s+([A-Za-z0-9 &'.-]{2,30})/i)
  if (atMatch) return cleanMerchant(atMatch[1])

  // Try "to <Merchant>" pattern  e.g. "payment to Netflix"
  const toMatch = original.match(/\bto\s+([A-Za-z0-9 &'.-]{2,30})/i)
  if (toMatch) return cleanMerchant(toMatch[1])

  // Try "by <Merchant>" pattern  e.g. "credited by Employer Payroll"
  const byMatch = original.match(/\bby\s+([A-Za-z0-9 &'.-]{2,30})/i)
  if (byMatch) return cleanMerchant(byMatch[1])

  // Try "from <Merchant>" pattern  e.g. "transfer from Google Pay"
  const fromMatch = original.match(/\bfrom\s+([A-Za-z0-9 &'.-]{2,30})/i)
  if (fromMatch) return cleanMerchant(fromMatch[1])

  return 'Unknown Merchant'
}

function cleanMerchant(raw) {
  return raw
    .trim()
    .replace(/\s+/g, ' ')         // collapse multiple spaces
    .replace(/[^a-zA-Z0-9 &'.-]/g, '') // remove special chars
    .slice(0, 40)                  // cap at 40 chars
    || 'Unknown Merchant'
}

// ── Helper: extract date ─────────────────────────────────────────────────────

function extractDate(sms) {
  // Try DD-Mon-YY or DD-Mon-YYYY  e.g. 02-Apr-26  or  02-Apr-2026
  const monthNames = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
  const namedMatch = sms.match(
    new RegExp(`(\\d{1,2})[\\-/\\s](${monthNames})[\\-/\\s](\\d{2,4})`, 'i')
  )
  if (namedMatch) {
    const [, day, mon, year] = namedMatch
    const fullYear = year.length === 2 ? `20${year}` : year
    const date = new Date(`${mon} ${day} ${fullYear}`)
    if (!isNaN(date)) return date.toISOString().split('T')[0]
  }

  // Try DD/MM/YYYY or DD-MM-YYYY
  const numericMatch = sms.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/)
  if (numericMatch) {
    const [, day, month, year] = numericMatch
    const date = new Date(`${year}-${month}-${day}`)
    if (!isNaN(date)) return date.toISOString().split('T')[0]
  }

  // Fallback to today's date
  return new Date().toISOString().split('T')[0]
}

// ── Helper: infer category from merchant ────────────────────────────────────

function inferCategory(merchant, type) {
  if (type === TRANSACTION_TYPES.FRAUD)  return 'Suspicious'
  if (type === TRANSACTION_TYPES.CREDIT) return 'Other'

  const lowerMerchant = merchant.toLowerCase()

  for (const [keyword, category] of Object.entries(CATEGORY_MAP)) {
    if (lowerMerchant.includes(keyword)) return category
  }

  return 'Other'
}
// ── XML Parser ────────────────────────────────────────────────────────────────
// Parses the XML file exported by "SMS Backup & Restore" Android app
// The XML format looks like this:
//
// <?xml version="1.0" encoding="UTF-8"?>
// <smses count="3">
//   <sms
//     address="HDFCBK"
//     date="1743580800000"
//     body="Your A/c XX4521 debited Rs.2500 at Swiggy on 02-Apr-26"
//     readable_date="Apr 02, 2026"
//   />
// </smses>
//
// Only SMS from known bank senders are parsed.
// Non-financial SMS (OTPs, promotions) are skipped automatically.

// Known bank sender IDs — SMS from these addresses are parsed
const BANK_SENDERS = [
  'hdfcbk', 'icicibk', 'sbiinb', 'axisbk', 'kotakbk',
  'yesbnk', 'indusind', 'pnbsms', 'boiind', 'unionbk',
  'canbnk', 'idbi', 'rblbk', 'federal', 'idfcbk',
  'paytm', 'gpay', 'phonepe', 'amazonpay', 'mobikwik',
]

/**
 * parseXMLFile(xmlString, accountId)
 *
 * @param {string} xmlString  - Raw XML string from the uploaded file
 * @param {number} accountId  - Account ID to attach to each transaction
 * @returns {object}          - { transactions[], skipped, total }
 */
export function parseXMLFile(xmlString, accountId) {
  const result = {
    transactions: [],
    skipped:      0,
    total:        0,
  }

  try {
    // Use browser's built-in DOMParser to parse XML
    const parser  = new DOMParser()
    const xmlDoc  = parser.parseFromString(xmlString, 'text/xml')

    // Check for XML parse errors
    const parseError = xmlDoc.querySelector('parsererror')
    if (parseError) {
      throw new Error('Invalid XML file. Please upload a valid SMS Backup & Restore file.')
    }

    // Get all <sms> elements
    const smsElements = xmlDoc.querySelectorAll('sms')
    result.total = smsElements.length

    smsElements.forEach(sms => {
      const address = (sms.getAttribute('address') || '').toLowerCase()
      const body    = sms.getAttribute('body') || ''
      const dateMs  = sms.getAttribute('date')

      // Skip non-bank SMS
      const isBank = BANK_SENDERS.some(sender => address.includes(sender))
      if (!isBank) {
        result.skipped++
        return
      }

      // Skip empty bodies
      if (!body.trim()) {
        result.skipped++
        return
      }

      // Parse the SMS body using existing parseSMS function
      const transaction = parseSMS(body, accountId)

      // Skip if parseSMS couldn't extract meaningful data
      if (!transaction) {
        result.skipped++
        return
      }

      // Override date with the actual SMS timestamp if available
      if (dateMs && !isNaN(parseInt(dateMs))) {
        const actualDate = new Date(parseInt(dateMs))
        transaction.date = actualDate.toISOString().split('T')[0]
      }

      // Store raw SMS for backend reference (never shown to user)
      transaction.rawSMS = body

      result.transactions.push(transaction)
    })

    return result
  } catch (error) {
    throw new Error(error.message || 'Failed to parse XML file.')
  }
}