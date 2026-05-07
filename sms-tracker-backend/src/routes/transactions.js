import express     from 'express'
import Transaction from '../models/Transaction.js'
import Account     from '../models/Account.js'
import protect     from '../middleware/auth.js'

const router = express.Router()

// All transaction routes require login
router.use(protect)

// ────────────────────────────────────────────────────────
// @route   GET /api/transactions
// @desc    Get transactions for an account
// @query   accountId, type, startDate, endDate, page, limit
// @access  Protected
// ────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const {
      accountId,
      type,
      startDate,
      endDate,
      page  = 1,
      limit = 50,
    } = req.query

    if (!accountId) {
      return res.status(400).json({
        success: false,
        message: 'accountId query parameter is required.',
      })
    }

    // Verify the account belongs to the logged in user
    const account = await Account.findOne({
      _id:    accountId,
      userId: req.user._id,
    })

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      })
    }

    // Build query filter dynamically
    const filter = {
      userId:    req.user._id,
      accountId: accountId,
    }

    // Filter by type if provided  e.g. ?type=credit
    if (type) filter.type = type

    // Filter by date range if provided
    if (startDate || endDate) {
      filter.date = {}
      if (startDate) filter.date.$gte = new Date(startDate)
      if (endDate)   filter.date.$lte = new Date(endDate)
    }

    // Pagination
    const pageNum   = Math.max(1, parseInt(page))
    const limitNum  = Math.min(100, parseInt(limit))
    const skipCount = (pageNum - 1) * limitNum

    // Run query and count in parallel for performance
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ date: -1 })       // newest first
        .skip(skipCount)
        .limit(limitNum),
      Transaction.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      count:   transactions.length,
      total,
      page:    pageNum,
      pages:   Math.ceil(total / limitNum),
      data:    transactions,
    })
  } catch (error) {
    console.error('Get transactions error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error fetching transactions.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   POST /api/transactions
// @desc    Save parsed transactions from SMS upload
// @body    { transactions: [...] }
// @access  Protected
// ────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { transactions } = req.body

    if (!transactions || !Array.isArray(transactions)) {
      return res.status(400).json({
        success: false,
        message: 'transactions array is required.',
      })
    }

    if (transactions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'transactions array cannot be empty.',
      })
    }

    // Validate every transaction has required fields
    const invalid = transactions.filter(
      t => !t.accountId || !t.type || !t.amount || !t.merchant || !t.date
    )

    if (invalid.length > 0) {
      return res.status(400).json({
        success: false,
        message: `${invalid.length} transaction(s) are missing required fields.`,
      })
    }

    // Verify all accountIds belong to the logged in user
    const accountIds = [...new Set(transactions.map(t => t.accountId))]

    const validAccounts = await Account.find({
      _id:    { $in: accountIds },
      userId: req.user._id,
    })

    if (validAccounts.length !== accountIds.length) {
      return res.status(403).json({
        success: false,
        message: 'One or more accounts do not belong to this user.',
      })
    }

    // Attach userId to every transaction before saving
    const toInsert = transactions.map(t => ({
      userId:    req.user._id,
      accountId: t.accountId,
      type:      t.type,
      amount:    t.amount,
      merchant:  t.merchant,
      date:      new Date(t.date),
      category:  t.category || 'Other',
      rawSMS:    t.rawSMS   || '',
    }))

    // insertMany is faster than multiple save() calls
    const saved = await Transaction.insertMany(toInsert)

    res.status(201).json({
      success: true,
      count:   saved.length,
      message: `${saved.length} transaction(s) saved successfully.`,
      data:    saved,
    })
  } catch (error) {
    console.error('Post transactions error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error saving transactions.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   DELETE /api/transactions/:id
// @desc    Delete a single transaction
// @access  Protected
// ────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    })

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.',
      })
    }

    await transaction.deleteOne()

    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully.',
    })
  } catch (error) {
    console.error('Delete transaction error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error deleting transaction.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   GET /api/transactions/summary
// @desc    Get spending summary grouped by category
// @query   accountId, days
// @access  Protected
// ────────────────────────────────────────────────────────
router.get('/summary', async (req, res) => {
  try {
    const { accountId, days = 30 } = req.query

    if (!accountId) {
      return res.status(400).json({
        success: false,
        message: 'accountId is required.',
      })
    }

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days))

    // MongoDB aggregation pipeline
    const summary = await Transaction.aggregate([
      {
        // Only this user's transactions in this account
        $match: {
          userId:    req.user._id,
          accountId: new (await import('mongoose')).default.Types.ObjectId(accountId),
          date:      { $gte: cutoffDate },
          type:      { $in: ['debit', 'bill', 'fraud'] },
        },
      },
      {
        // Group by category and sum amounts
        $group: {
          _id:   '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        // Rename _id to category for cleaner response
        $project: {
          _id:      0,
          category: '$_id',
          total:    1,
          count:    1,
        },
      },
      {
        // Highest spending first
        $sort: { total: -1 },
      },
    ])

    res.status(200).json({
      success: true,
      days:    parseInt(days),
      data:    summary,
    })
  } catch (error) {
    console.error('Summary error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error fetching summary.',
    })
  }
})

export default router