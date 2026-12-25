# IronLog — Self-Hosted Offline-First Gym Tracker

An offline-first PWA workout tracker (inspired by Hevy) paired with a self-hosted desktop analytics dashboard and SQLite backend in a single Docker container.

## Features

- **Mobile PWA (`/`)**: Hevy-style workout logger with routines, empty workouts, live duration timer, set types (`Normal`, `Warmup`, `Failure`, `Drop`), previous-set hints, check-off completion, auto rest timer, and offline IndexedDB caching + sync queue.
- **Local Exercise Library**: Bundled with 897 public-domain exercises (`yuhonas/free-exercise-db`) cached locally on the device, plus custom exercise creation.
- **Self-Hosted Desktop Dashboard (`/dashboard`)**: Daily/Weekly/Monthly volume & set charts, 12-week consistency heatmap, Personal Records (Epley 1RM), exercise strength progression, muscle group split, full searchable logs, and CSV/JSON export.
- **Offline Sync**: Works offline at the gym; queued workouts, routines, and custom exercises automatically sync to the Docker SQLite server via `POST /api/sync` when reconnected.

## Run with Docker

```bash
docker compose up -d --build
```

- Mobile PWA: `http://<your-host>:3001/`
- Desktop Dashboard: `http://<your-host>:3001/dashboard`

> **Tip for iOS/Android PWA install**: Serve over HTTPS (e.g., via Tailscale Serve, Caddy, or Nginx Proxy Manager) so your phone allows "Add to Home Screen" with full offline Service Worker support.

## Local Development

```bash
# Terminal 1 — Backend API (port 3001)
npm run dev:server

# Terminal 2 — Vite PWA Dev Server (port 5173, proxies /api to 3001)
npm run dev:client
```
