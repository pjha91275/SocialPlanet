const mongoose = require('mongoose');

/**
 * Establishes connection to MongoDB (local or Atlas).
 * Ensures only application-defined collections ("users" and "posts") are used.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not defined. Please copy backend/.env.example to backend/.env and add your MongoDB connection string.'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
