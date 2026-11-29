# LAB10 — Complete NestJS Request Pipeline

A practical NestJS 11 + TypeScript API demonstrating the HTTP request lifecycle with a working Products API and automated tests.

## Run in VS Code (no Postman required)

1. Open this repository folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm install` once.
4. Copy `.env.example` to `.env` and keep `API_KEY=development-key` for the local demo.
5. Run `npm run start:dev` and leave that terminal running.
6. Open a second terminal and run `npm run api:check`.

You can also use **Terminal → Run Task**:
- **LAB10: Start API** starts the NestJS development server.
- **LAB10: Check API (health + protected products)** checks the public health endpoint, the authenticated Products endpoint, and verifies that a request without an API key is rejected.

The VS Code debugger is available from **Run and Debug → LAB10: Debug API**.

> The API key is deliberately required on protected routes. The 401 response is expected when the `x-api-key` header is missing or incorrect. The local smoke-check script reads `API_KEY` from `.env` and sends the header automatically. Do not commit your real `.env` file.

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

## API endpoints

Base URL: `http://localhost:3000/api`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| GET | `/api/pipeline` | API key | Pipeline stage overview |
| POST | `/api/products` | API key | Create product |
| GET | `/api/products` | API key | List products |
| GET | `/api/products/:id` | API key | Get product |
| PATCH | `/api/products/:id` | API key | Update product |
| DELETE | `/api/products/:id` | API key | Delete product |

The API key is sent in the `x-api-key` request header. Success responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": ... }`. Every response receives an `x-request-id` header.

## Other commands

- `npm run build` — compile
- `npm run lint` — lint TypeScript
- `npm test -- --runInBand` — unit tests
- `npm run test:e2e -- --runInBand` — HTTP pipeline tests
- `npm run start:prod` — run compiled app

## Design note

The product store is intentionally in-memory to keep focus on NestJS request processing; data resets when the process restarts. The API-key guard is an educational authentication example, not production identity management.
