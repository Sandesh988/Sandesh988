import mongoose from 'mongoose'

// Connects to MongoDB Atlas using the URI from .env
// Called once when the server starts in server.js
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI)

    console.log(`MongoDB connected: ${conn.connection.host}`)
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`)

    // Exit process if database connection fails
    // No point running the server without a database
    process.exit(1)
  }
}

export default connectDB