import dotenv from 'dotenv'

// dotenv MUST be configured before any other imports
// that need environment variables
dotenv.config()

import app       from './src/app.js'
import connectDB from './src/config/db.js'

const PORT = process.env.PORT || 8000

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
    console.log(`Health check: http://localhost:${PORT}/api/health`)
  })
})