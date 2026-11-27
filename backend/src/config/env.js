module.exports = {
  env: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.APP_PORT || 5000),
    db: {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      name: process.env.DB_NAME || 'productivity_saas',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      dialect: process.env.DB_DIALECT || 'mysql'
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET || 'change_me_access_secret',
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1h'
    }
  }
};
