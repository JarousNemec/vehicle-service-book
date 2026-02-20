# Deployment Guide

Deployment for the **Vehicle Service Book** app using Docker Compose. Targets a single server on a local network; no reverse proxy or authentication required.

---

## Prerequisites

- Docker Engine 20.10+
- Docker Compose v2 (`docker compose` or `docker-compose`)
- Git

---

## 1. Get the Code

```bash
git clone <repository-url> vehicle-service-book
cd vehicle-service-book
```

---

## 2. Build and Start

```bash
docker-compose build
docker-compose up -d
```

The app starts on port **3000**. First start takes longer — the database is initialised and migrations run automatically.

---

## 3. Access

```
http://<server-ip>:3000
```

No authentication. Intended for local network access only.

---

## 4. Data Persistence

All persistent data lives in two bind-mounted directories created automatically on first run:

| Host path | Container path | Contents |
|-----------|---------------|----------|
| `./data/db/` | `/app/data/db/` | SQLite database (`database.sqlite`) |
| `./data/uploads/` | `/app/data/uploads/` | Uploaded photos and PDF documents |

**Back these up** before updating or moving the deployment.

---

## 5. Environment Variables

No `.env` file needed. All variables are defined in `docker-compose.yml`:

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `DATABASE_PATH` | `/app/data/db/database.sqlite` |
| `UPLOADS_PATH` | `/app/data/uploads` |

---

## 6. Health Check

The Dockerfile includes a built-in health check:

- **Interval:** 30 s
- **Timeout:** 3 s
- **Start period:** 5 s (grace period after container start)
- **Retries:** 3

Check status:

```bash
docker inspect --format='{{.State.Health.Status}}' vehicle-service-book-app-1
```

Or simply:

```bash
docker-compose ps
```

---

## 7. Updating

```bash
git pull
docker-compose build
docker-compose up -d
```

`up -d` replaces the running container with the new image. Data in `./data/` is unaffected.

---

## 8. Logs and Troubleshooting

**Follow live logs:**

```bash
docker-compose logs -f app
```

**Common issues:**

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| Container exits immediately | Build failed or port 3000 in use | Check `docker-compose logs app`; free the port |
| `EACCES` on `./data/` | Host directory permissions | `chmod -R 777 ./data` or match UID 1000 |
| Database errors on start | Corrupt SQLite file | Stop app, replace/delete `./data/db/database.sqlite`, restart |
| Uploads not persisting | Volume not mounted | Verify `./data/uploads/` exists on host and is writable |
| Health check `unhealthy` | App crashed after start | Check logs; restart with `docker-compose restart app` |

**Restart the app:**

```bash
docker-compose restart app
```

**Stop everything:**

```bash
docker-compose down
```

> `docker-compose down` does **not** delete `./data/`. Data is safe.
