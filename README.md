# LAB10 — Complete NestJS Request Pipeline

A practical NestJS 11 + TypeScript API demonstrating the HTTP request lifecycle with a working Products API and automated tests.

## Request lifecycle

```text
HTTP request
  -> Express adapter
  -> RequestContextMiddleware (request ID)
  -> Route matching and handler resolution
  -> Global guards (API-key authentication / @Public metadata)
  -> Global interceptors: pre-handler logging
  -> Parameter extraction and pipes (ParseUUIDPipe + ValidationPipe / DTO validation)
  -> Controller handler
  -> Injected ProductsService
  -> Global interceptors: response envelope
  -> HTTP response

Uncaught exception -> AllExceptionsFilter -> consistent error response
```

Middleware executes before guards; guards execute before interceptors; interceptors wrap handler execution; pipes transform/validate arguments before the handler; exception filters handle uncaught exceptions.

## Stack

- NestJS 11, TypeScript, Node.js 20+
- Express platform adapter
- Modules, controllers, providers and dependency injection
- Middleware, guards, custom decorators, interceptors, pipes and exception filters
- class-validator + class-transformer
- Jest unit tests, Supertest end-to-end tests, GitHub Actions CI

## Run locally

```bash
npm install
cp .env.example .env
npm run start:dev
```

API base URL: `http://localhost:3000/api`. Set `API_KEY`; the development fallback is `development-key`. Send it in the `x-api-key` header for protected endpoints. `GET /api/health` is public.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| GET | `/api/pipeline` | API key | Pipeline stage overview |
| POST | `/api/products` | API key | Create product |
| GET | `/api/products` | API key | List products |
| GET | `/api/products/:id` | API key | Get product |
| PATCH | `/api/products/:id` | API key | Update product |
| DELETE | `/api/products/:id` | API key | Delete product |

Example:

```bash
curl http://localhost:3000/api/products -H "x-api-key: development-key"

curl -X POST http://localhost:3000/api/products \
  -H "x-api-key: development-key" -H "content-type: application/json" \
  -d '{"name":"Keyboard","price":49.99,"stock":10}'
```

Success responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": ... }`. Every response receives an `x-request-id` header.

## Commands

- `npm run build` — compile
- `npm run lint` — lint TypeScript
- `npm test -- --runInBand` — unit tests
- `npm run test:e2e -- --runInBand` — HTTP pipeline tests
- `npm run start:prod` — run compiled app

## Design note

The product store is intentionally in-memory to keep focus on NestJS request processing; data resets when the process restarts. The API-key guard is an educational authentication example, not production identity management.
