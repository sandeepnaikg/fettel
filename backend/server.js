require('dotenv').config() // MUST be first — loads .env before any config module evaluates process.env

const app = require('./app')
const { env } = require('./src/config/env')
const logger = require('./src/config/logger')
const { sequelize } = require('./src/models')

let server

const startServer = async () => {
  try {
    if (process.env.TARA_ADULT_PREVIEW === '1' && env.nodeEnv === 'production') {
      if (!env.jwt.accessSecret || env.jwt.accessSecret.trim().length < 32) {
        throw new Error('The hosted Tara preview needs a JWT_ACCESS_SECRET of at least 32 characters.')
      }
      if (!process.env.OPENAI_API_KEY?.trim()) {
        throw new Error('The hosted Tara preview needs OPENAI_API_KEY in the server environment.')
      }
    }
    await sequelize.authenticate()
    logger.info('"server.js","startServer()","Connected to DB successfully......"')

    server = app.listen(env.port, () => {
      logger.info(
        `"server.js","startServer()","=== App running on port ${env.port} on ${env.nodeEnv} ==="`
      )
    })
  } catch (error) {
    logger.error(`"server.js","startServer()","Unable to start server — ${error.message}"`)
    process.exit(1)
  }
}

startServer()
