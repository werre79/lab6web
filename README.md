# URL Shortener Service (Lab 6)

Design-first URL shortener service built with **Express.js 5**, **OpenAPI 3.0.3**, **Swagger UI**, **PostgreSQL**, and **pg-promise** inside **Docker Compose**.

## Tech Stack

- **Runtime:** Node.js `v20+` (ES Modules)
- **Web Framework:** Express.js `5.x`
- **Database & Driver:** PostgreSQL `16` + `pg-promise`
- **API Spec & Docs:** `openapi.yaml` (OpenAPI `3.0.3`) + `swagger-ui-express` + `yaml`
- **Containerization:** Docker + Docker Compose (`compose.yaml`)

## Project Structure

```text
.
├── compose.yaml            # Docker Compose services (app + db + named volume)
├── Dockerfile              # Node.js 20 Alpine image for the Express server
├── openapi.yaml            # OpenAPI 3.0.3 specification (single source of truth)
├── .env.sample             # Environment variables template (copy to .env)
├── db/
│   └── init.sql            # Initial PostgreSQL schema (links table & constraints)
├── src/
│   ├── app.js              # Express 5 app assembly, middleware order, Swagger UI
│   ├── server.js           # Entry point, dotenv loading, graceful shutdown
│   ├── config/env.js       # Environment config and BASE_URL normalization
│   ├── db/index.js         # pg-promise setup and DB health check
│   ├── middleware/
│   │   └── errorHandler.js # AppError, JSON syntax error handler, 404 & 500 JSON
│   ├── routes/
│   │   ├── health.js       # GET /health
│   │   ├── links.js        # CRUD /api/links
│   │   └── redirect.js     # GET /:code (302 Found + atomic click increment)
│   └── utils/
│       ├── codeGenerator.js
│       ├── serializer.js
│       └── validators.js
├── tests/                  # Automated node:test unit and route tests
└── test.txt                # Swagger UI curl verification commands
```

## Quick Start (Zero to Running)

1. **Clone the repository and enter the project directory:**
   ```bash
   git clone <repository-url>
   cd lab6web
   ```

2. **Create `.env` from the sample template:**
   ```bash
   cp .env.sample .env
   ```
   Optionally update `POSTGRES_PASSWORD` (and `PORT` / `BASE_URL` if port `8080` is occupied on your machine).

3. **Build and start containers:**
   ```bash
   docker compose up --build
   ```
   Or run in detached mode:
   ```bash
   docker compose up -d --build
   ```

4. **Verify running endpoints:**
   - Swagger UI: `http://localhost:8080/api-docs`
   - Health check: `http://localhost:8080/health`

## API Endpoints

All routes are documented in [`openapi.yaml`](./openapi.yaml):

| Method & Path | Description | Status Codes |
| :--- | :--- | :--- |
| `GET /health` | Service and PostgreSQL readiness check | `200`, `503` |
| `POST /api/links` | Create short link (auto Base62 code or custom `alias`) | `201` (+`Location`), `400`, `409` |
| `GET /api/links` | List all shortened links | `200` |
| `GET /api/links/{code}` | Get metadata and click count for one link | `200`, `404` |
| `PATCH /api/links/{code}` | Update `originalUrl` of an existing short link | `200`, `400`, `404` |
| `DELETE /api/links/{code}` | Delete a short link | `204`, `404` |
| `GET /{code}` | Redirect to original URL and increment `clicks` | `302` (+`Location`), `404` |

## Verification & Checks

- **Run automated unit and route tests (requires Node.js 20+ locally):**
  ```bash
  npm install
  npm test
  ```

- **Lint the OpenAPI specification:**
  ```bash
  npx @redocly/cli lint openapi.yaml
  ```

- **Test health check without database:**
  ```bash
  docker compose stop db
  curl -i http://localhost:8080/health   # returns 503 Service Unavailable
  docker compose up -d
  ```

- **Verify data persistence across restarts:**
  ```bash
  docker compose down
  docker compose up -d
  curl http://localhost:8080/api/links
  ```
  *(Note: `docker compose down` preserves the `postgres_data` volume; `docker compose down --volumes` deletes all stored database data.)*
