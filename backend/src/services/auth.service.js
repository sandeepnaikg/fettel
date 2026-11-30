const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { env } = require('../config/env');
const { ageBandFor } = require('./study-age');

function requireAgeBand(birthDate) {
  const ageBand = ageBandFor(birthDate);
  if (!ageBand) throw Object.assign(new Error('Enter a valid date of birth. Sage Mode accounts are available from age 13.'), { statusCode: 422 });
  return ageBand;
}

function createSession(user) {
  const ageBand = requireAgeBand(user.birthDate);
  if (!env.jwt.accessSecret) throw Object.assign(new Error('Account sign-in is not configured on this server.'), { statusCode: 503 });
  return {
    user: { id: user.id, email: user.email, ageBand },
    accessToken: jwt.sign({ sub: user.id, ageBand }, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpiresIn })
  };
}

const register = async ({ email, password, birthDate }) => {
  requireAgeBand(birthDate);
  if (!env.jwt.accessSecret) throw Object.assign(new Error('Account sign-in is not configured on this server.'), { statusCode: 503 });
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    const error = new Error('Email already registered');
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, passwordHash, birthDate });
  return createSession(user);
};

const login = async ({ email, password, birthDate }) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  if (!user.birthDate) {
    if (!birthDate) return { needsBirthDate: true };
    requireAgeBand(birthDate);
    await User.update({ birthDate }, { where: { id: user.id, birthDate: null } });
    await user.reload();
  }
  return createSession(user);
};

module.exports = { register, login };
