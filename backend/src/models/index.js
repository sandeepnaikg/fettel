const { Sequelize, DataTypes } = require('sequelize');
const { env } = require('../config/env');

const nodeEnv = process.env.NODE_ENV || 'development';
const isLocal = nodeEnv === 'development' || nodeEnv === 'local';

// ─── Sequelize instance ───────────────────────────────────────────────────────
const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: false,
  force: false,
  timezone: '+00:00', // Store all dates in UTC
  pool: isLocal
    ? {
        max: 5,
        min: 0,
        acquire: 60000,
        idle: 180000
      }
    : {
        max: 15,
        min: 2,
        acquire: 60000,
        idle: 10000,
        evict: 1000
      },
  dialectOptions: {
    connectTimeout: 60000, // 60s connection timeout
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
  }
});

// ─── Models ───────────────────────────────────────────────────────────────────
const db = {};

db.sequelize = sequelize;
db.Sequelize = Sequelize;

db.User = require('./user')(sequelize, DataTypes);

// ─── Associations (add here as models grow) ───────────────────────────────────
// e.g. db.User.hasMany(db.Task)

module.exports = db;
