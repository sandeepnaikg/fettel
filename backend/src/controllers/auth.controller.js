const logger = require('../config/logger')
const authService = require('../services/auth.service')

const register = async (req, res) => {
  try {
    const data = await authService.register(req.body)
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data
    })
  } catch (error) {
    logger.error(`"auth.controller.js","register()","${error.message}"`)
    const statusCode = error.statusCode || 500
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Unable to register user'
    })
  }
}

const login = async (req, res) => {
  try {
    const data = await authService.login(req.body)
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data
    })
  } catch (error) {
    logger.error(`"auth.controller.js","login()","${error.message}"`)
    const statusCode = error.statusCode || 500
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Unable to login'
    })
  }
}

module.exports = { register, login }
