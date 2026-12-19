const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const userRoutes = require('./routes/userRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust proxy when hosted on Render / reverse proxies (needed for rate limiter IPs)
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS — allow configured frontend origins (supports comma-separated list)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (Postman, curl, health checks)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(cleanOrigin) ||
        /^https:\/\/.*\.vercel\.app$/.test(cleanOrigin) ||
        /^https:\/\/.*\.netlify\.app$/.test(cleanOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Rate limiting for API protection
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again shortly.',
  },
});
app.use('/api', apiLimiter);

// Parse JSON & URL-encoded payloads (6mb supports compressed base64 images)
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));

// Health check endpoint (useful for Render & verifying two collections)
app.get('/api/health', async (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  let collections = [];
  if (dbReady) {
    try {
      const list = await mongoose.connection.db.listCollections().toArray();
      collections = list.map((c) => c.name);
    } catch (_err) {
      collections = [];
    }
  }

  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    service: 'SocialPlanet API',
    status: dbReady ? 'healthy' : 'database_disconnected',
    collections,
    timestamp: new Date().toISOString(),
  });
});

// Root welcome route
app.get('/', (_req, res) => {
  res.json({
    name: 'SocialPlanet Mini Social Post API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      posts: '/api/posts',
      users: '/api/users',
    },
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);

// 404 & Error Handlers
app.use(notFound);
app.use(errorHandler);

module.exports = app;
