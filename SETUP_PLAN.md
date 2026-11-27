# Productivity App Setup Plan (Expo + Node.js MVC)

This setup plan is updated to match your exact stack and current scope:

- Frontend: Expo + TypeScript + Tailwind (NativeWind) + TanStack Query + Zustand
- Backend: Node.js 22 + JavaScript + MVC + Sequelize + MySQL + JWT + bcrypt + Winston + Docker
- Current product scope: only 3 onboarding pages in mobile app for now

---

## 1) Project Goals (Current Phase)

- Build the project foundation for a productivity SaaS app.
- Setup frontend and backend with clean architecture and tooling.
- Deliver only the onboarding flow (3 pages) on frontend in this phase.
- Keep backend ready for auth and future modules (tasks, habits, reminders).

---

## 2) Final Tech Stack

### Frontend (Mobile)

- Expo (React Native)
- TypeScript
- NativeWind (Tailwind CSS for React Native)
- TanStack Query (server state and caching)
- Zustand (client/global state)
- React Navigation
- Axios
- AsyncStorage

### Backend (API)

- Node.js 22
- Express.js
- JavaScript (not TypeScript)
- MVC structure
- Sequelize ORM
- SQL database (MySQL 8.x)
- JWT authentication
- bcrypt password hashing
- Winston logging
- Docker + Docker Compose

---

## 3) Monorepo Layout

```text
productivity-saas/
  frontend/                 # Expo app (TypeScript)
  backend/                  # Node.js 22 API (JavaScript MVC)
  README.md
  SETUP_PLAN.md
```

---

## 4) Environment and Tooling Setup

### Required Tools

- Node.js 22.x
- npm
- Git
- Docker Desktop
- Expo Go app (Android/iOS)
- MySQL 8.x (local or Docker)

### Environment Files

- `frontend/.env` for API base URL and app-level config
- `backend/.env` for DB, JWT, server config
- `backend/.env.example` and `frontend/.env.example` as templates

---

## 5) Backend Setup Plan (Node 22 + JS MVC)

Backend will follow your reference pattern closely.

### 5.1 Folder Structure (Target)

```text
backend/
├─ .github/
│  └─ workflows/
├─ .vscode/
│  └─ settings.json
├─ api-documentation/
│  ├─ routes/
│  ├─ api_docs.json
│  └─ index.html
├─ db/
│  ├─ seed/
│  ├─ migrations/
│  ├─ query-scripts/
│  └─ master-db.sql
├─ internal-docs/
│  ├─ business-logic/
│  └─ technical-flow/
├─ app-logs/
├─ postman/
│  ├─ collections/
│  ├─ environments/
│  └─ README.md
├─ src/
│  ├─ config/
│  ├─ controllers/
│  ├─ helpers/
│  ├─ middlewares/
│  ├─ models/
│  ├─ routes/
│  ├─ services/
│  ├─ utilities/
│  └─ validations/
├─ app.js
├─ server.js
├─ package.json
├─ Dockerfile
├─ docker-compose.yml
├─ .sequelizerc
├─ .eslintrc.js
├─ .prettierrc
├─ README.md
└─ CHANGELOG.md
```

### 5.2 Backend Dependencies

Core dependencies:

- express, cors, helmet, morgan
- sequelize, sequelize-cli, mysql2
- jsonwebtoken
- bcrypt
- dotenv
- winston
- joi or zod (optional validation layer)

Dev dependencies:

- nodemon
- eslint, prettier
- jest, supertest

### 5.3 Backend Setup Steps

1. Initialize Node project in `backend/` with JavaScript entrypoints (`app.js`, `server.js`).
2. Configure Sequelize + `.sequelizerc` for `db/migrations`, `db/seed`, `src/models`.
3. Configure DB connection via environment-based config (`src/config`).
4. Add base MVC wiring:
   - route -> controller -> service -> model
5. Add auth foundation:
   - password hashing with bcrypt
   - JWT issue/verify middleware
6. Add centralized Winston logger:
   - request logs
   - error logs
   - separate file output into `app-logs/`
7. Add Docker setup:
   - `Dockerfile` for Node 22 API
   - `docker-compose.yml` for API + SQL DB
8. Add lint, format, and test scripts in `package.json`.

### 5.4 Backend Initial API Scope (Foundation Only)

- Health check route (`/health`)
- Auth skeleton routes:
  - register
  - login
  - refresh token (optional in first cut)
- No task/habit/reminder business APIs in this phase unless needed for onboarding.

---

## 6) Frontend Setup Plan (Expo + TS + Tailwind + Zustand)

### 6.1 Frontend Folder Structure (Target)

```text
frontend/
├─ assets/
├─ src/
│  ├─ components/
│  ├─ screens/
│  │  └─ onboarding/
│  ├─ navigation/
│  ├─ services/
│  │  └─ api/
│  ├─ store/
│  ├─ hooks/
│  ├─ types/
│  ├─ constants/
│  └─ utils/
├─ App.tsx
├─ babel.config.js
├─ tailwind.config.js
├─ nativewind-env.d.ts
├─ package.json
└─ tsconfig.json
```

### 6.2 Frontend Dependencies

- expo
- typescript
- nativewind
- tailwindcss
- @tanstack/react-query
- zustand
- @react-navigation/native (+ required dependencies)
- axios
- @react-native-async-storage/async-storage

### 6.3 Frontend Setup Steps

1. Initialize Expo app with TypeScript in `frontend/`.
2. Setup NativeWind + Tailwind configuration.
3. Setup React Navigation container and onboarding stack.
4. Setup TanStack Query provider at app root.
5. Setup Zustand store for onboarding progress state.
6. Setup Axios client and environment-based API base URL.

### 6.4 Current Frontend Scope: Onboarding Only (3 Pages)

Create only these 3 screens now:

1. Welcome screen
   - App intro, value proposition, "Get Started" button
2. Features/Benefits screen
   - Brief cards about productivity workflow
3. Personalization starter screen
   - basic preference capture (goal/focus choice) + "Continue"

Include:

- Skip and Next controls
- Progress indicator (1/3, 2/3, 3/3)
- Persist onboarding completion flag (AsyncStorage + Zustand)
- On completion, route to placeholder `Auth/Home` screen

Do not build full auth, tasks, habits, or profile screens in this phase.

---

## 7) Coding Standards

- Frontend in strict TypeScript
- Backend in modern JavaScript (Node 22 compatible)
- ESLint + Prettier enabled in both apps
- Keep controller logic thin; business logic in services
- Validate request payloads before controller execution
- Use Winston for all backend logs (avoid raw console logs in production)

---

## 8) Milestone Plan

### Milestone 1: Setup (Day 1-2)

- Expo frontend initialized with NativeWind, TanStack Query, Zustand
- Backend initialized with Node 22, Express MVC, Sequelize, Docker

### Milestone 2: Backend Foundation (Day 3-4)

- DB connectivity, migration setup, JWT/bcrypt auth skeleton, Winston logger

### Milestone 3: Frontend Onboarding (Day 5-6)

- Complete all 3 onboarding pages with navigation and persisted completion state

### Milestone 4: Integration (Day 7)

- Connect frontend to backend health/auth stubs
- Final cleanup, lint pass, docs update

---

## 9) Immediate Next Actions

1. Scaffold backend folders/files to match MVC reference structure.
2. Setup backend `package.json` scripts and Docker files for Node 22.
3. Scaffold Expo app with TypeScript + NativeWind + TanStack Query + Zustand.
4. Build onboarding navigation flow with exactly 3 screens.
5. Add README instructions for running frontend/backend locally.

If you want, next I can directly scaffold both `frontend` and `backend` based on this plan and generate starter code/config files.
