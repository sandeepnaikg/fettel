const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const requireAuth = (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    const error = new Error('Missing access token');
    error.statusCode = 401;
    return next(error);
  }

  try {
    req.auth = jwt.verify(token, env.jwt.accessSecret);
    return next();
  } catch (_error) {
    const error = new Error('Invalid or expired access token');
    error.statusCode = 401;
    return next(error);
  }
};

module.exports = { requireAuth };
