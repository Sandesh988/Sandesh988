import express       from 'express'
import User          from '../models/User.js'
import generateToken from '../config/generateToken.js'
import protect       from '../middleware/auth.js'

const router = express.Router()

// ── Helper: send user response ────────────────────────────
// Keeps the response shape consistent across register and login
function sendUserResponse(res, statusCode, user, token) {
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id:    user._id,
      name:  user.name,
      email: user.email,
      phone: user.phone,
    },
  })
}

// ────────────────────────────────────────────────────────
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// ────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required.',
      })
    }

    // Check if user already exists with this email
    const existingUser = await User.findOne({ email: email.toLowerCase() })
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    // Create the user — password is hashed automatically
    // by the pre-save hook in User.js
    const user = await User.create({
      name,
      email,
      phone,
      password,
    })

    // Generate JWT token for immediate login after register
    const token = generateToken(user._id)

    sendUserResponse(res, 201, user, token)
  } catch (error) {
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message)
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      })
    }

    console.error('Register error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error during registration.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Login with email/phone + password
// @access  Public
// ────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body

    // Validate required fields
    if (!emailOrPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/phone and password are required.',
      })
    }

    // Find user by email or phone
    // .select('+password') overrides the select:false in schema
    // so we can compare the password
    const user = await User.findOne({
      $or: [
        { email: emailOrPhone.toLowerCase() },
        { phone: emailOrPhone },
      ],
    }).select('+password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      })
    }

    // Compare entered password with stored hash
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      })
    }

    // Generate JWT token
    const token = generateToken(user._id)

    sendUserResponse(res, 200, user, token)
  } catch (error) {
    console.error('Login error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error during login.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   GET /api/auth/me
// @desc    Get currently logged in user
// @access  Protected
// ────────────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    // req.user is attached by the protect middleware
    res.status(200).json({
      success: true,
      user: {
        id:        req.user._id,
        name:      req.user.name,
        email:     req.user.email,
        phone:     req.user.phone,
        createdAt: req.user.createdAt,
      },
    })
  } catch (error) {
    console.error('Get me error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error.',
    })
  }
})

// ────────────────────────────────────────────────────────
// @route   POST /api/auth/logout
// @desc    Logout (client just discards the token)
// @access  Protected
// ────────────────────────────────────────────────────────
router.post('/logout', protect, (req, res) => {
  // JWT is stateless — logout is handled client-side
  // by deleting the token from storage
  // This endpoint just confirms the action server-side
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
})

export default router