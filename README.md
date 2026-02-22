# Real-Time Interview Preparation Platform Frontend

## Step 1: Project Initialization

This frontend is scaffolded for:

- React + JavaScript (JS/JSX) + Vite
- Redux Toolkit
- Tailwind CSS
- Axios
- Monaco Editor
- STOMP WebSocket over SockJS

Install dependencies:

```bash
cd "/Users/himanshumishra/Documents/New project/frontend"
npm install
```

## Step 2: Environment

Create `.env` from `.env.example`:

```bash
cp .env.example .env
```

Defaults:

- `VITE_API_BASE_URL=http://localhost:8080/api/v1`
- `VITE_WS_URL=http://localhost:8080/ws`

## Step 3: Run

```bash
npm run dev
```

## Folder Architecture

- `src/app`: Redux store, root reducer, listener middleware
- `src/routes`: Route guards and router
- `src/shared`: API client/interceptors, env, constants, hooks
- `src/features/auth`: auth slice, thunks, persistence
- `src/features/admin`: admin analytics state and API thunks
- `src/features/problems`: problems state and API thunks
- `src/features/submissions`: submissions state and API thunks
- `src/features/interview-room`: room slice, socket client, room components
- `src/pages`: page-level screens
- `src/layouts`: app shell layout

## Auth + Token Refresh

- Login/register through `/auth/login`, `/auth/register`
- Admin login screen: `/admin/login` (uses `/auth/login` and requires `role=ADMIN`)
- Access token is attached via Axios request interceptor
- On `401`, Axios response interceptor refreshes token using `/auth/refresh`
- Refresh tokens and user are persisted in localStorage
- Protected routes enforce authentication; role guard enforces admin routes

## WebSocket Integration

Uses backend STOMP/SockJS contracts:

- Connect: `/ws`
- Publish: `/app/rooms/{roomId}/join|leave|chat|code`
- Subscribe: `/topic/rooms/{roomId}/events`, `/topic/rooms/{roomId}/state`
- Room state API: `/rooms/{roomId}/state`

## Interview Room

- Participants panel
- Realtime chat panel
- Monaco code editor
- Debounced code broadcast over WebSocket
- Code submit to `/submissions`

## Backend Integration Notes

This frontend is aligned with your Spring Boot backend API namespace `/api/v1` and auth payload structure.

Admin panel (`/admin/problems`) includes:

- Problem creation form (`POST /problems`)
- Test case and time-limit configuration per problem
- Analytics overview (`GET /admin/analytics/overview`)

Submission behavior in interview room:

- On submit, frontend polls submission status until evaluation completes
- Displays final status and backend feedback for test case results
