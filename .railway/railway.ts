import { defineRailway, github, mysql, project, service } from 'railway/iac'

export default defineRailway((ctx) => {
  const database = mysql('tara-preview-db')
  const api = service('tara-preview', {
    source: github('sandeepnaikg/sagemode', { rootDirectory: 'backend' }),
    preDeploy: 'npm run db:migrate',
    healthcheck: '/v1/health',
    healthcheckTimeout: 120,
    env: {
      NODE_ENV: 'production',
      DB_HOST: database.env.MYSQLHOST,
      DB_PORT: database.env.MYSQLPORT,
      DB_NAME: database.env.MYSQLDATABASE,
      DB_USER: database.env.MYSQLUSER,
      DB_PASSWORD: database.env.MYSQLPASSWORD,
      JWT_ACCESS_SECRET: ctx.shared.JWT_ACCESS_SECRET,
      OPENAI_API_KEY: ctx.shared.OPENAI_API_KEY,
      TARA_ADULT_PREVIEW: '1',
    },
  })

  return project('sagemode-preview', { resources: [database, api] })
})
