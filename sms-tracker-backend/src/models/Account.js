import mongoose from 'mongoose'

const accountSchema = new mongoose.Schema(
  {
    // Which user owns this account
    userId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },

    bankName: {
      type:     String,
      required: [true, 'Bank name is required'],
      trim:     true,
    },

    // Last 4 digits only — never store full account number
    accountNumber: {
      type:     String,
      required: [true, 'Account number is required'],
      trim:     true,
    },

    balance: {
      type:    Number,
      default: 0,
    },

    // Whether this account is still active
    isActive: {
      type:    Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
)

// ── Index ─────────────────────────────────────────────────
// Speed up queries that filter by userId
accountSchema.index({ userId: 1 })

const Account = mongoose.model('Account', accountSchema)

export default Account