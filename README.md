# TradeFlow

A flexible, trade-configurable field service management platform for solo tradespeople and small crews (1–10 people).

Supports plumbers, electricians, HVAC technicians, cleaners, landscapers, handymen, and any custom trade. When a user registers, the platform auto-configures itself for their trade — default job types, service categories, checklists, and invoice line items. Everything is editable after setup.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend API | Node.js + Express + TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Web App | React + Vite + Tailwind CSS |
| Mobile App | React Native + Expo |
| Payments | Stripe |
| Maps / GPS | Google Maps API |
| Real-time | Socket.io |
| Background Jobs | Bull + Redis |
| File Storage | Local filesystem (dev) / AWS S3 (prod) |
| Email | Nodemailer + SendGrid |
| SMS | Twilio |
| Push Notifications | Expo Push Notifications |

---

## Prerequisites

- **Node.js** 18 or higher
- **PostgreSQL** 14 or higher (running locally or via Docker)
- **Redis** 6 or higher (running locally or via Docker)
- **npm** 9 or higher

---

## Installation

Install all workspace dependencies from the root:

```bash
cd tradeflow
npm install
```

---

## Environment Setup

Copy the example environment files and fill in your values:

```bash
# Backend
cp backend/.env.example backend/.env

# Web
cp web/.env.example web/.env
```

At minimum, set the following in `backend/.env`:

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/tradeflow
JWT_SECRET=your-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here
REDIS_URL=redis://localhost:6379
```

---

## Database Setup

```bash
# Run migrations
cd backend
npx prisma migrate dev

# Seed initial data
npx prisma db seed
```

---

## Running the Apps

From the `tradeflow/` root:

```bash
# Start the backend API (port 3000)
npm run dev:backend

# Start the web app (port 5173)
npm run dev:web

# Start the mobile app (Expo)
npm run dev:mobile
```

Or run each individually:

```bash
# Backend
cd backend && npm run dev

# Web
cd web && npm run dev

# Mobile
cd mobile && npm start
```

---

## Project Structure

```
tradeflow/
├── backend/          # Node.js + Express REST API
│   ├── src/
│   │   ├── config/       # Environment config
│   │   ├── middleware/   # Express middleware
│   │   ├── modules/      # Feature modules (auth, jobs, customers, etc.)
│   │   ├── jobs/         # Bull background job workers
│   │   ├── sockets/      # Socket.io event handlers
│   │   └── utils/        # Shared utilities
│   └── prisma/           # Database schema and migrations
│
├── web/              # React web app
│   └── src/
│       ├── api/          # Axios client and API functions
│       ├── components/   # Reusable UI components
│       ├── pages/        # Page components
│       ├── store/        # Zustand state stores
│       ├── hooks/        # Custom React hooks
│       └── utils/        # Utilities
│
├── mobile/           # React Native + Expo mobile app
│   ├── app/              # Expo Router file-based routes
│   │   ├── (auth)/       # Login and register screens
│   │   └── (tabs)/       # Main tab navigator screens
│   └── src/
│       ├── api/          # Axios client
│       ├── store/        # Zustand stores (with SecureStore persistence)
│       ├── components/   # Reusable RN components
│       └── db/           # WatermelonDB offline models
│
└── shared/           # Shared TypeScript types and constants
    └── src/
        ├── types/        # TypeScript interfaces and enums
        └── constants/    # Trade configs, plan limits, etc.
```

---

## Subscription Plans

| Plan | Users | Price |
|---|---|---|
| Solo | 1 | $29/month |
| Small Team | 2–5 | $59/month |
| Growing Team | 6–10 | $99/month |

All features included on every plan — no add-ons, no hidden fees.

---

## Supported Trades

- Plumber
- Electrician
- HVAC Technician
- Cleaner
- Landscaper
- Handyman
- Custom (define your own)
