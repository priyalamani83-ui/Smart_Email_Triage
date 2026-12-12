<<<<<<< HEAD
# Smart Email Triage & Action Board System

A hackathon project built with React.js, Python FastAPI, and SQLite.

## Project Structure

- `frontend/` — React.js user interface
- `backend/` — Python FastAPI server, SQLite database, and triage logic

## Frontend

Run these commands from the project root:

```powershell
npm run dev
npm run build
```

## Backend

Install dependencies and start the API from the project root:

```powershell
py -m pip install -r backend/requirements.txt
npm run backend
```

API docs: `http://127.0.0.1:8000/docs`
## Backend

Install the Python dependencies and start the FastAPI server from the project root:

```powershell
py -m pip install -r backend/requirements.txt
py -m uvicorn backend.main:app --reload --port 8000
```

The API documentation is available at `http://127.0.0.1:8000/docs`.

When the frontend is running, Vite proxies `/api` requests to the backend at port 8000.

=======
# Smart_Email_Triage
An AI-powered Smart Email Triage Dashboard that classifies emails, identifies critical messages, prioritizes support tickets, and tracks SLA status.
>>>>>>> 85e9e12a8ec686a208f6f4208c30bc0a6ff7d315cceb837fb42430baa969a5fa
