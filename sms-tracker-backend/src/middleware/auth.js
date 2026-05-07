import jwt     from 'jsonwebtoken'
import User    from '../models/User.js'

// ── Protect middleware ────────────────────────────────────
// Add this to any route that requires login
// Usage: router.get('/accounts', protect, getAccounts)
//
// What it does:
// 1. Reads the Authorization header
// 2. Verifies the JWT token
// 3. Attaches the user object to req.user
// 4. Calls next() to proceed to the route handler
// If anything fails → returns 401 Unauthorized

const protect = async (req, res, next) => {
  try {
    let token

    // Token must be sent as:  Authorization: Bearer <token>
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1]
    }

    // No token found in header
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. No token provided.',
      })
    }

    // Verify token signature and expiry
    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
      // Token is expired or tampered
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Token is invalid or expired.',
      })
    }

    // Find the user the token belongs to
    // .select('-password') makes sure password hash is never attached to req.user
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. User no longer exists.',
      })
    }

    // Attach user to request — available in all route handlers after this
    req.user = user

    next()
  } catch (error) {
    console.error('Auth middleware error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Server error during authentication.',
    })
  }
}

export default protect