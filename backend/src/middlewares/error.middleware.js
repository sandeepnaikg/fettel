const logger = require('../config/logger')

// 404 — no matching route
const notFoundHandler = (req, res) => {
  logger.error(`"error.middleware.js","notFoundHandler()","Route not found: ${req.method} ${req.originalUrl}"`)
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  })
}

// 500 — uncaught error that bubbled up to Express global error handler
// Controllers handle their own errors; this is the last safety net
const errorHandler = (error, req, res, _next) => {
  logger.error(`"error.middleware.js","errorHandler()","${error.message}"`)
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Internal server error'
  })
}

module.exports = { notFoundHandler, errorHandler }
