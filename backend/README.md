# Backend API

## Run locally

1. Copy `.env.example` to `.env`.
2. Install deps: `npm install`
3. Run API: `npm run dev`
4. Run migrations: `npm run db:migrate`

Base URL: `http://localhost:5000/api`

- Health: `GET /health`
- Register: `POST /auth/register`
- Login: `POST /auth/login`
