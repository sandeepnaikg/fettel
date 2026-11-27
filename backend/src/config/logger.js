const winston = require('winston')
const moment = require('moment-timezone')
require('winston-daily-rotate-file')

// ─── IST timestamp formatter ───────────────────────────────────────────────────
const istTimestamp = () => moment().tz('Asia/Kolkata').format('YYYY-MM-DD HH:mm:ss.SSS')

// ─── Shared log format ─────────────────────────────────────────────────────────
const logFormat = winston.format.printf(({ level, message }) => {
  return `${istTimestamp()} [${level.toUpperCase()}] ${message}`
})

// ─── Daily rotate transport — all logs ────────────────────────────────────────
const combinedTransport = new winston.transports.DailyRotateFile({
  dirname: 'app-logs',
  filename: '%DATE%-combined.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: false,
  maxFiles: '60d'
})

// ─── Daily rotate transport — errors only ─────────────────────────────────────
const errorTransport = new winston.transports.DailyRotateFile({
  dirname: 'app-logs',
  filename: '%DATE%-error.log',
  datePattern: 'YYYY-MM-DD',
  level: 'error',
  zippedArchive: false,
  maxFiles: '60d'
})

// ─── Logger ───────────────────────────────────────────────────────────────────
const logger = winston.createLogger({
  level: 'http',
  format: winston.format.combine(logFormat),
  transports: [
    new winston.transports.Console({ format: logFormat }),
    combinedTransport,
    errorTransport
  ]
})

module.exports = logger
