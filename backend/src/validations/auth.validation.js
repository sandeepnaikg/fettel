const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  birthDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  birthDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/)
});

module.exports = { registerSchema, loginSchema };
