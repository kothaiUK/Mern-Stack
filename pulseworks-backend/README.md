# PulseWorks backend

## Configure MongoDB

The default configuration connects to a local MongoDB server at
`mongodb://127.0.0.1:27017/pulseworks`. Make sure the MongoDB service is running.
MongoDB Compass can connect to `mongodb://127.0.0.1:27017` to view the local
database.

Uploads are stored locally in the backend's `uploads` directory, with file
metadata stored in the `pulseworks` MongoDB database. Uploaded files are served
from `/uploads`. Supported files are JPG, PNG, and PDF up to 2 MB.

Copy `.env.example` to `.env` if needed. Set `MONGODB_DB` to another database
name if required. To use Atlas instead, replace `MONGODB_URI` with your Atlas
connection string and allow the backend machine's IP in Atlas Network Access.
Keep `.env` private.

## Authentication

Passwords are stored as bcrypt hashes. Login issues a short-lived JWT session
token. The frontend stores it in `sessionStorage`, which keeps each tab's
account separate and retains that tab's login after reload. The token is
accessible to frontend JavaScript, so protect the app against XSS and use HTTPS
in production. API clients must send it in an `Authorization: Bearer` header.
Public sign-up is disabled. The administrator creates and deactivates user
accounts and can reset regular users' passwords. Admins manage the dashboard,
employees, files, and all tasks. Regular users see only tasks assigned to their
account and can update only those tasks' status. Signing out revokes only the
current tab's session; deactivating an account or resetting its password
revokes all its sessions.

Set `JWT_SECRET` in `.env` to a unique random value of at least 32 bytes. You
can generate one with:

```sh
node -p "require('node:crypto').randomBytes(64).toString('hex')"
```

Set `FRONTEND_ORIGINS` to the exact frontend origin (default:
`http://localhost:5173`). Development also allows Vite's fallback origin
`http://localhost:5175`; production only allows configured origins. Then
create the first administrator from an interactive terminal; the password
prompt is hidden:

```sh
npm run create-admin
```

If an administrator is locked out, reset that account from an interactive
backend terminal. Enter the admin email and a new strong password when prompted;
the password is hidden, and existing admin sessions are revoked:

```sh
npm run reset-admin-password
```

Sign in through the frontend. The session expires after one hour. Login
rate-limiting is enabled in production and disabled during local development.
Backend security checks can be run with `npm test`.

## Gemini AI assistant

Set `GEMINI_API_KEY` in `.env` to the API key provided by Google AI Studio.
Optionally set `GEMINI_MODEL` (the default is `gemini-3.5-flash-lite`). Restart the
backend after changing these values. The AI chat endpoint requires a signed-in
PulseWorks account and sends API requests from the backend, so the Gemini key is
never exposed to the frontend. The chat UI maintains an authenticated Socket.IO
WebSocket connection: clients send `ai:message` events and receive
`ai:started`, `ai:reply`, or `ai:error` events. The session is checked when the
socket connects and again before each AI request. AI requests are limited to
10 per signed-in user per minute per backend process.

Administrators also keep an authenticated socket open for live workspace
updates. When a regular user changes the status of an assigned task, connected
administrator sessions receive a `task:status-changed` event. The admin UI
shows a notification and refreshes task data and dashboard statistics without
requiring a page reload. Regular users receive live notifications and task-list
refreshes when an administrator assigns, updates, reassigns, or deletes one of
their tasks.

Use the single frontend link for both administrators and regular users:
`http://localhost:5173/`. After sign-in, the workspace is selected from the
account's role. Each tab has its own session: you can sign in as an admin in
one tab and different users in other tabs, and each tab retains its own account
after reload. Signing out affects only that tab. Closing a tab clears its
`sessionStorage` session.

Auth endpoints are:

- `POST /api/auth/login` — verify credentials and return a tab-scoped session token
- `GET /api/auth/me` — return the signed-in account
- `POST /api/auth/logout` — revoke the current tab's session token

Admin-only user endpoints are:

- `GET /api/users` — list active users for task assignment
- `GET /api/users?includeInactive=true` — list all accounts for administration
- `POST /api/users` — create a regular user with `name`, `email`, and a password
- `PATCH /api/users/:id/active` — activate or deactivate a regular account
- `PATCH /api/users/:id/password` — set a regular account's password; existing sessions are revoked

Existing tasks without an account assignment remain visible to administrators
only. Assign a task to an active user account for that user to work on it.

## Employee API

All routes are prefixed with `/api/employees` and administrator-only:

- `GET /` — list employees
- `GET /:id` — get one employee
- `POST /` — create an employee with `name` and `email`
- `PUT /:id` — update an employee
- `DELETE /:id` — delete an employee

## Task API

All task routes are prefixed with `/api/tasks`. Administrators can create,
edit, and delete tasks. Regular users can list and update the status of tasks
assigned to their own account:

- `GET /` — list tasks
- `GET /:id` — get one task
- `POST /` — administrator creates a task with `title`, active `assignedUser` ID,
  and optional `priority`
- `PUT /:id` — update task details or status
- `DELETE /:id` — delete a task

Task records are stored in MongoDB, so they remain available after restarting
the frontend or backend.

## Dashboard and upload history

- `GET /api/dashboard/stats` — administrator-only employee, task, and upload counts
- `GET /api/upload` — administrator-only list of saved uploads, newest first
- `POST /api/upload` — administrator-only JPG, PNG, or PDF upload

## Test employee CRUD in Postman

Start the backend and sign in as an administrator with
`POST http://localhost:3000/api/auth/login`. Copy the `token` from the response
and set the collection's `token` variable. Then import
`postman/PulseWorks-Employee-CRUD.postman_collection.json` into Postman. Send
the requests in order: Create stores the employee ID automatically, then List,
Get by ID, Update, and Delete use it. The collection targets
`http://localhost:3000/api/employees`.

For task CRUD, import
`postman/PulseWorks-Task-CRUD.postman_collection.json`, sign in as an
administrator, set its `assignedUserId` variable to an active user ID, then
send the requests in order. The Create request stores the task ID for Get,
Update, and Delete.

## Run

From this directory, install dependencies with `npm install`, then start the
backend with `npm run dev` for development or `npm start` for production. The
server waits for MongoDB to connect before listening on the configured port.
