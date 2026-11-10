# Monitoring (Prometheus + Grafana)

Monitoring for the LMS backend.

- **Prometheus** collects numbers from the backend every 15 seconds and stores them as time series.
- **Grafana** shows those numbers as dashboards.

## Why we use it

An exam platform has busy, high-stakes moments, such as hundreds of students starting the same exam at 9:00.
We need to know, while it is happening, whether the system is coping:

| Question | Metric that answers it |
|---|---|
| Is the backend up? | `up{job="lms-backend"}` |
| How much traffic is there, and on which endpoints? | `http_requests_total` by `route` |
| Is it getting slow? (e.g. exam submission taking >1s) | `http_request_duration_seconds` (p95) |
| Are requests failing? | 5xx share of `http_requests_total` |
| Is someone guessing passwords? | `lms_login_attempts_total{result="failure"}` |
| Is the database the bottleneck? | `lms_db_pool_connections{state="waiting"}` |
| Is Node running out of memory or blocked? | `process_resident_memory_bytes`, `nodejs_eventloop_lag_*` |

Without monitoring, we only find problems when students complain.
With monitoring, we see the problem on the dashboard, or an alert fires, and we can also look back afterwards to see what happened.

## Run it

1. From the project root, start the whole stack (Postgres, backend, frontend, Prometheus, Grafana):

   ```bash
   cp .env.example .env    # then change the secrets
   docker compose up -d --build
   ```

2. Open:
   - App: http://localhost:8081
   - Prometheus: http://localhost:9091. Check **Status → Targets**: `lms-backend` should be **UP**.
   - Grafana: http://localhost:3001. Log in as `admin` / `admin` (or your `GRAFANA_ADMIN_PASSWORD`), then open **Dashboards → LMS → LMS Backend Overview**.
   - Raw metrics: http://localhost:5001/metrics

Stop it with `docker compose down`. Add `-v` to also delete the stored data.

## Files

```
monitoring/                                # used by ../docker-compose.yml
├── prometheus/
│   ├── prometheus.yml                     # what to scrape and how often
│   └── alert-rules.yml                    # backend down, 5xx rate, slow p95, login-failure spike
└── grafana/
    ├── provisioning/datasources/          # auto-adds Prometheus as a data source
    ├── provisioning/dashboards/           # auto-loads dashboards from ../dashboards
    └── dashboards/lms-backend.json        # the LMS Backend Overview dashboard
```

The backend side is `backend/src/config/metrics.js`. It uses `prom-client` and exposes `GET /metrics`.

Requests are labelled by route *pattern* (`/api/courses/:id`), not by the real URL.
Otherwise every course ID would create a new time series.

## Notes for deployment

- Change the Grafana password: set `GRAFANA_ADMIN_PASSWORD` before `up`.
- `/metrics` is public in this setup. In production, block it at the reverse proxy or firewall so only Prometheus can reach it.
- To scrape a backend running directly on your machine (`npm run dev`) instead of in Docker, change the target in `prometheus.yml` to `host.docker.internal:5001`.
