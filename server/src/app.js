const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { env } = require('./config/env');
const { connectDB, getDbStatus } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const isLocalDevOrigin = (origin) =>
  !env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (
        env.clientUrls.includes(normalized) ||
        env.clientUrls.includes('*') ||
        isLocalDevOrigin(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: false }));

if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again shortly.',
  },
});

// Ensure MongoDB connects lazily in serverless environments (e.g., Vercel Functions)
const ensureDbConnected = async (req, _res, next) => {
  if (env.isTest || getDbStatus() === 'connected') {
    return next();
  }
  if (!env.mongoUri) {
    return next(new ApiError(500, 'MONGO_URI is not configured on the server.'));
  }
  try {
    await connectDB(env.mongoUri);
    return next();
  } catch (err) {
    return next(
      new ApiError(503, `Database connection unavailable: ${err.message}`)
    );
  }
};

app.get('/', async (_req, res) => {
  if (!env.isTest && env.mongoUri && getDbStatus() !== 'connected') {
    try {
      await connectDB(env.mongoUri);
    } catch {
      // Report current database status truthfully in payload below
    }
  }
  res.status(200).json({
    success: true,
    data: {
      service: 'staynest-api',
      status: 'ok',
      database: getDbStatus(),
      health: '/api/health',
      endpoints: [
        '/api/auth',
        '/api/listings',
        '/api/bookings',
        '/api/reviews',
        '/api/wishlists',
      ],
    },
  });
});

app.get('/api/health', async (_req, res) => {
  if (!env.isTest && env.mongoUri && getDbStatus() !== 'connected') {
    try {
      await connectDB(env.mongoUri);
    } catch {
      // Report disconnected status truthfully
    }
  }
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'staynest-api',
      database: getDbStatus(),
      timestamp: new Date().toISOString(),
    },
  });
});

const noStore = (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
};

app.use('/api/auth', noStore, authLimiter, ensureDbConnected, authRoutes);
app.use('/api/listings', ensureDbConnected, listingRoutes);
app.use('/api/bookings', noStore, ensureDbConnected, bookingRoutes);
app.use('/api/reviews', ensureDbConnected, reviewRoutes);
app.use('/api/wishlists', noStore, ensureDbConnected, wishlistRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
