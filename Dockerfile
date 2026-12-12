# Single-container image: builds the React frontend, then serves UI + API
# from one FastAPI process on $PORT (default 8080).
#
#   docker build -t smart-email-triage .
#   docker run --rm -p 8080:8080 -e TRIAGE_JWT_SECRET=<long-random-secret> smart-email-triage
#   -> http://localhost:8080

# --- Stage 1: build the frontend -------------------------------------------
FROM node:20-alpine AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Same-origin by default: API calls go to /api on this same server.
ENV VITE_API_URL=/api
RUN npm run build

# --- Stage 2: runtime -------------------------------------------------------
FROM python:3.12-slim
WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    ENVIRONMENT=production \
    FRONTEND_DIST=/app/frontend/dist

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend
COPY --from=frontend-build /build/frontend/dist ./frontend/dist

EXPOSE 8080
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
