# Redis Caching Demo (CRM)

A full-stack demo showing how Redis caching dramatically speeds up API responses compared to direct SQL Server queries. Same endpoint, same code path, different speed — the `useCache` flag drives the decision.

## Tech Stack

- **Frontend:** React 19, Redux Toolkit, Tailwind CSS
- **Backend:** Express 5, Node.js
- **Database:** SQL Server (via msnodesqlv8)
- **Cache:** Redis

## Demo Flow

### Step 1 — `GET /tasks` (always hits DB)

Fetches all 3 tasks from SQL Server. Selectively caches tasks with `useCache: true` in Redis, skips the rest.

### Step 2 — `GET /tasks/:id` for a cached task (Redis hit)

Finds it in Redis, returns instantly. Response: `source: "cache"`, duration ~0-1ms.

### Step 3 — `GET /tasks/:id` for a non-cached task (DB hit)

Not in Redis, queries SQL Server directly. Response: `source: "database"`, duration ~2-14ms.

![Demo flow — fetching all tasks and per-task cache status](frontend/public/snapshot%201.png)

![Lookup results — Redis cache vs database speed comparison](frontend/public/snapshot%202.png)

## Setup

### Prerequisites

- Node.js
- SQL Server (local, Windows Auth)
- Redis server running on `localhost:6379`

### Install & Run

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
npm install
npm start
```

The backend seeds 3 demo tasks on every startup:

| Task | `useCache` | Behavior |
|------|-----------|----------|
| Complex report: aggregate monthly sales data | `true` | Cached in Redis after `GET /tasks` |
| Frequent lookup: get current user profile | `true` | Cached in Redis after `GET /tasks` |
| Rare admin task: update system config | `false` | Always hits SQL Server |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/tasks` | Fetch all tasks (DB), selectively cache in Redis |
| GET | `/tasks/:id` | Fetch single task (Redis if cached, else DB) |
| POST | `/tasks` | Create a new task |
| PUT | `/tasks/:id` | Update a task |
| DELETE | `/tasks/:id` | Delete a task |
| POST | `/cache/clear/:id` | Clear Redis cache for a specific task |
| GET | `/health` | Health check (Redis connectivity) |
