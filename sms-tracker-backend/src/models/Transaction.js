import mongoose from 'mongoose'

const transactionSchema = new mongoose.Schema(
  {
    // Which user this transaction belongs to
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },

    // Which bank account this transaction belongs to
    accountId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Account',
      required: true,
    },

    // Transaction type — matches frontend TRANSACTION_TYPES constants
    type: {
      type:     String,
      enum:     ['credit', 'debit', 'bill', 'fraud'],
      required: [true, 'Transaction type is required'],
    },

    amount: {
      type:     Number,
      required: [true, 'Amount is required'],
      min:      [0, 'Amount cannot be negative'],
    },

    merchant: {
      type:     String,
      required: [true, 'Merchant name is required'],
      trim:     true,
    },

    // ISO date string e.g. '2026-04-02'
    date: {
      type:     Date,
      required: [true, 'Date is required'],
    },

    category: {
      type:    String,
      enum:    [
        'Food',
        'Shopping',
        'Utilities',
        'Transport',
        'Entertainment',
        'Healthcare',
        'Suspicious',
        'Other',
      ],
      default: 'Other',
    },

    // Raw SMS body — stored for reference, never sent to client
    rawSMS: {
      type:   String,
      select: false, // never returned in API responses
    },

    // Whether this transaction was flagged by ML or manual review
    isFraudConfirmed: {
      type:    Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
)

// ── Indexes ───────────────────────────────────────────────
// Speed up the most common queries
transactionSchema.index({ userId: 1, accountId: 1 })
transactionSchema.index({ userId: 1, type: 1 })
transactionSchema.index({ userId: 1, date: -1 })

// ── Virtual: formatted amount ─────────────────────────────
// Adds a formattedAmount field without storing it in DB
transactionSchema.virtual('formattedAmount').get(function () {
  return `₹${this.amount.toLocaleString('en-IN')}`
})

const Transaction = mongoose.model('Transaction', transactionSchema)

export default Transaction