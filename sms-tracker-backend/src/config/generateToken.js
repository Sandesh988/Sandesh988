import jwt from 'jsonwebtoken'

// Generates a signed JWT token for a given user ID
// Called after successful login or register
// Token contains only the user ID — everything else
// is fetched fresh from DB on each request via the protect middleware

const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
}

export default generateToken