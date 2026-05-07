import express    from 'express'
import cors       from 'cors'
import dotenv     from 'dotenv'

// Route imports
import authRoutes         from './routes/auth.js'
import accountRoutes      from './routes/accounts.js'
import transactionRoutes  from './routes/transactions.js'

// Load environment variables from .env file
dotenv.config()

const app = express()

// ── Middleware ───────────────────────────────────────────
// Allow requests from the React frontend
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))

// Parse incoming JSON request bodies
app.use(express.json())

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }))

// ── Routes ───────────────────────────────────────────────
app.use('/api/auth',         authRoutes)
app.use('/api/accounts',     accountRoutes)
app.use('/api/transactions', transactionRoutes)

// ── Health check ─────────────────────────────────────────
// Visit http://localhost:8000/api/health to confirm server is running
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'SMS Tracker API is running',
    timestamp: new Date().toISOString(),
  })
})

// ── 404 handler ──────────────────────────────────────────
// Catches any request that doesn't match a route above
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.url} not found`,
  })
})

// ── Global error handler ─────────────────────────────────
// Catches any error thrown inside a route handler
app.use((err, req, res, next) => {
  console.error('Server error:', err.message)
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  })
})

export default app