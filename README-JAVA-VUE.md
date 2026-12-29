# Vue 3 + Java Spring Boot + PostgreSQL migration

The project now contains a separate production-oriented stack scaffold:

- `frontend-vue/`: Vue 3 + Vite frontend. It currently has a migration UI and calls `/api/health`.
- `backend-java/`: Spring Boot 3.4 / Java 21 API. It includes Actuator, validation, JPA, PostgreSQL, Flyway and a health endpoint.
- `backend-java/src/main/resources/db/migration/V1__initial_schema.sql`: PostgreSQL schema for users, shop connections and product snapshots.
- `docker-compose.yml`: local PostgreSQL 16 only.

The existing root `index.html`, `app.js`, and `server.js` remain as the earlier Node demo so the already deployed preview does not break while the Java/Vue migration is reviewed.

## Local prerequisites

- Java 21 JDK
- Maven 3.9+
- Node.js 20+
- Docker Desktop (for local PostgreSQL)

The current machine does not have `java` or `mvn` on PATH, so Java compilation could not be run here. Node syntax and the old demo tests remain separate from this migration scaffold.

The project now includes a portable JDK 21 and Maven setup under the workspace `tools/` directory for this development session. Those tools are ignored by Git and are not part of the application source.

## Start the database

```powershell
docker compose up -d postgres
```

## Start the Java API

```powershell
cd backend-java
mvn spring-boot:run
```

The API listens on `http://localhost:8080`; health is `http://localhost:8080/api/health`.

## Start the Vue frontend

```powershell
cd frontend-vue
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to the Java API.

## Production/public deployment next steps

1. Install/configure Java 21 and Maven in CI, then build `backend-java` with `mvn clean package`.
2. Provision managed PostgreSQL; set `DATABASE_URL`, `DATABASE_USERNAME`, and `DATABASE_PASSWORD` as secrets. Never use the local compose password in production.
3. Deploy the Java Docker image to a service that supports long-running web services and health checks. Set `PORT`, `FRONTEND_ORIGIN`, and a strong secret configuration.
4. Build `frontend-vue` with `npm ci && npm run build`, deploy `dist/` to a CDN/static host, and set the API base/reverse proxy to the Java HTTPS origin.
5. Configure HTTPS, CORS for the exact frontend origin, domain/DNS, logs, metrics, database backups, connection pool limits, rate limits and alerting.
6. Only after the Java callback and token lifecycle are implemented, set the exact HTTPS TikTok Partner Center redirect URL. The current callback is not implemented.
7. Run staged load tests. The requested 5,000 concurrent users and about 1,000 actions/minute require measured capacity; this scaffold is not a capacity guarantee.

For Render, deploy the Java API and Vue static site as separate services or use a Docker-based service. The existing root `render.yaml` still describes the old Node demo and should not be used as the final Java/Vue production deployment manifest.
