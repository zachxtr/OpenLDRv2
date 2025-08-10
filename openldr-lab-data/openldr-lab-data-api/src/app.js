const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const healthRoutes = require('./routes/health');
const requestsRoutes = require('./routes/requests');
const resultsRoutes = require('./routes/results');
const patientsRoutes = require('./routes/patients');
const queryRoutes = require('./routes/query');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.API_PORT || 8080;

// Security middleware
app.use(helmet());

// CORS configuration
const corsOptions = {
  origin: process.env.API_CORS_ORIGINS ? process.env.API_CORS_ORIGINS.split(',') : ['http://localhost:3000'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Rate limiting
const rateLimitValue = parseInt(process.env.API_RATE_LIMIT, 10);
if (rateLimitValue > 0) {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: rateLimitValue, // limit each IP to X requests per windowMs
    message: {
      error: 'Too many requests from this IP, please try again later.',
      status_code: 429
    }
  });
  app.use(limiter);
}

// Logging middleware
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/results', resultsRoutes);
app.use('/api/patients', patientsRoutes);
app.use('/api/query', queryRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'OpenLDR Lab Data API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      requests: '/api/requests',
      results: '/api/results',
      patients: '/api/patients',
      query: '/api/query'
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    status_code: 404,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`OpenLDR Lab Data API server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app; 