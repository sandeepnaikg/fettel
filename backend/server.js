require('dotenv').config() // MUST be first — loads .env before any config module evaluates process.env

const app = require('./app')
const logger = require('./src/config/logger')
const { sequelize } = require('./src/models')

let server

const startServer = async () => {
  try {
    await sequelize.authenticate()
    logger.info('"server.js","startServer()","Connected to DB successfully......"')

    server = app.listen(process.env.APP_PORT, () => {
      logger.info(
        `"server.js","startServer()","=== App running on port ${process.env.APP_PORT} on ${process.env.NODE_ENV} ==="`
      )
    })
  } catch (error) {
    logger.error(`"server.js","startServer()","Unable to start server — ${error.message}"`)
    process.exit(1)
  }
}

startServer()
