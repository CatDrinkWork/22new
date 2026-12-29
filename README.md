# TikTok Shop MX seller dashboard — interactive prototype

This project is an interactive prototype for a Mexico local-seller workspace. It includes registration/login, per-user isolated demo shops, demo product search/filter/pagination, favorites, and notes. **All products and shops are fictional demo data. No TikTok Shop API, OAuth, or live store is connected.**

## Run locally

Requirements: Node.js 20 or newer.

```powershell
cd C:\Users\Administrator\Documents\deepseek-harness\default-workspace\tiktok-mx-dashboard
$env:SESSION_SECRET = 'replace-with-a-long-random-local-secret'
$env:DEMO_ALLOW_REGISTRATION = 'true'
npm start
```

Open `http://127.0.0.1:3000`. Use a throwaway email and a unique password of at least 12 characters. Local demo data is stored in `data/dev-store.json`.

## Interactive features

- Create an account and log in/out using an HttpOnly signed cookie.
- Add and select multiple fictional Mexican shop cards (up to 20 per user).
- Search, filter, sort, paginate, and view fictional sample products.
- Save per-user/per-shop favorites and notes.
- View fictional summary metrics and refresh the local sample list.

## Important production limits

The JSON file store is **development/demo only**. It is not safe for concurrent multi-instance production, does not provide backups, account recovery, email verification, or robust abuse controls, and must not be used for real seller/shop data. Public registration is disabled by default; enable it only for a controlled demo with `DEMO_ALLOW_REGISTRATION=true`. Never enable public registration on this JSON-store prototype as a production launch.

Before any public user test: set a strong `SESSION_SECRET`, enable registration intentionally, and understand that the service has no email verification, password reset, rate limiting, or durable database. For the requested 5,000 concurrent users / around 1,000 actions per minute, migrate to a managed PostgreSQL-backed architecture, add Redis/session and rate limiting, separate background workers, configure monitoring, then run load and security tests. This prototype has not been load-tested and makes no capacity guarantee.

The `/api/auth/tiktok/*` endpoints return 501. Do not register them in Partner Center. Real TikTok authorization, token exchange/storage/refresh, scope verification, and read-only product API integration remain unimplemented.

## Deployment notes

`render.yaml` creates a demo service with public registration disabled. Its local JSON storage is ephemeral on Render Free and unsuitable for multi-instance use. Do not treat this config as production-ready; use managed persistent PostgreSQL and a production service plan before storing any real account or shop data.
