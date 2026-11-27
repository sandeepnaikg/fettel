require('dotenv').config()
const { env } = require('./env')

const base = {
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: false,
  timezone: '+00:00',
  dialectOptions: {
    connectTimeout: 60000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
  }
}

module.exports = {
  local: { ...base },
  development: { ...base },
  test: { ...base, database: `${env.db.name}_test` },
  production: { ...base }
}
