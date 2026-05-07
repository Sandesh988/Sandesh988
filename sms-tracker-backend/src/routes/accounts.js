import express from 'express'
import Account from '../models/Account.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// All account routes require login
router.use(protect)

// ────────────────────────────────────────────────────────
// @route   GET /api/accounts
// @desc    Get all accounts for logged in user
// @access  Protected
// ────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const accounts = await Account.find({
      userId:   req.user._id,
      isActive: true,
    }).sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count:   accounts.length,
      data:    accounts,
    })
  } catch (error) {
    console.error('Get accounts error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error fetching accounts.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   POST /api/accounts
// @desc    Create a new bank account
// @access  Protected
// ────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { bankName, accountNumber, balance } = req.body

    // Validate required fields
    if (!bankName || !accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'Bank name and account number are required.',
      })
    }

    // Check if this account number already exists for this user
    const existing = await Account.findOne({
      userId:        req.user._id,
      accountNumber: accountNumber.trim(),
    })

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this number already exists.',
      })
    }

    const account = await Account.create({
      userId:        req.user._id,
      bankName:      bankName.trim(),
      accountNumber: accountNumber.trim(),
      balance:       balance || 0,
    })

    res.status(201).json({
      success: true,
      data:    account,
    })
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message)
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      })
    }

    console.error('Create account error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error creating account.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   PUT /api/accounts/:id
// @desc    Update account balance or details
// @access  Protected
// ────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const account = await Account.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    })

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      })
    }

    const { bankName, balance } = req.body

    if (bankName) account.bankName = bankName.trim()
    if (balance  !== undefined) account.balance = balance

    await account.save()

    res.status(200).json({
      success: true,
      data:    account,
    })
  } catch (error) {
    console.error('Update account error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error updating account.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   DELETE /api/accounts/:id
// @desc    Soft delete an account (sets isActive to false)
// @access  Protected
// ────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const account = await Account.findOne({
      _id:    req.params.id,
      userId: req.user._id,
    })

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      })
    }

    // Soft delete — keeps transaction history intact
    account.isActive = false
    await account.save()

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully.',
    })
  } catch (error) {
    console.error('Delete account error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error deleting account.',
    })
  }
})

export default router