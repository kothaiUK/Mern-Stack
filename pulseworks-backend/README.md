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

## Employee API

All routes are prefixed with `/api/employees`:

- `GET /` — list employees
- `GET /:id` — get one employee
- `POST /` — create an employee with `name` and `email`
- `PUT /:id` — update an employee
- `DELETE /:id` — delete an employee

## Task API

All task routes are prefixed with `/api/tasks`:

- `GET /` — list tasks
- `GET /:id` — get one task
- `POST /` — create a task with `title` and `assignedTo`; `priority` is optional
- `PUT /:id` — update task details or status
- `DELETE /:id` — delete a task

Task records are stored in MongoDB, so they remain available after restarting
the frontend or backend.

## Dashboard and upload history

- `GET /api/dashboard/stats` — employee, task, and upload counts
- `GET /api/upload` — list saved uploads, newest first
- `POST /api/upload` — save a JPG, PNG, or PDF upload

## Test employee CRUD in Postman

Start the backend, then import
`postman/PulseWorks-Employee-CRUD.postman_collection.json` into Postman. Send
the requests in order: Create stores the employee ID automatically, then List,
Get by ID, Update, and Delete use it. The collection targets
`http://localhost:3000/api/employees`.

For task CRUD, import
`postman/PulseWorks-Task-CRUD.postman_collection.json` and send its requests in
order. The Create request stores the task ID for Get, Update, and Delete.

## Run

From this directory, install dependencies with `npm install`, then start the
backend with `npm run dev` for development or `npm start` for production. The
server waits for MongoDB to connect before listening on the configured port.
