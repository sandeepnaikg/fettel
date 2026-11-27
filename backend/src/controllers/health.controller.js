const logger = require('../config/logger')
const { env } = require('../config/env')

const healthCheck = (_req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Service is healthy',
      data: {
        service: 'productivity-saas-backend',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    logger.error(`"health.controller.js","healthCheck()","${error.message}"`)
    return res.status(500).json({
      success: false,
      message: 'Health check failed'
    })
  }
}

module.exports = { healthCheck }
