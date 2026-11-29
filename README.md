# LAB10 — LAB9 Storefront + NestJS Request Pipeline

**LAB10 is the original LAB9 Form & Field store with the NestJS request pipeline integrated.** The original storefront, catalogue, product illustrations, and cart/checkout/confirmation/login/signup HTML pages are retained under `storefront/`.

## Run in VS Code (Windows)

```powershell
npm install
Copy-Item .env.example .env
npm run start:dev
```

Open **http://localhost:3000** for the storefront. Do not open the HTML files directly; the NestJS server serves the pages and API from one origin.

In a second terminal:

```powershell
npm test -- --runInBand
npm run api:check
```

## Existing store pages

- `/` — storefront with the four original products
- `/cart.html`, `/checkout.html`, `/confirmation.html`
- `/login.html`, `/signup.html`
- Original product-specific cart, checkout, and confirmation examples are also retained in `storefront/`.

The product catalogue is seeded with the original LAB9 products and is returned from `GET /api/products`. The front-end script unwraps the standard API response envelope before rendering the cards.

## NestJS request pipeline

1. Request-context middleware generates or accepts a validated request ID and returns `X-Request-Id`.
2. Global API-key guard protects the diagnostic `GET /api/pipeline` route. Health and product catalogue routes are explicitly public so the browser storefront can call the catalogue without custom headers.
3. Global `ValidationPipe` enforces DTO validation, whitelist handling, and rejection of unknown properties.
4. Logging interceptor records request method, URL, status, and duration.
5. Response interceptor wraps successful responses as `{ success, data }`.
6. Global exception filter returns consistent errors containing status, message, timestamp, path, and request ID.
7. `@Public()` and `@CurrentUser()` demonstrate route metadata and request-user extraction.

## API

Base URL: `http://localhost:3000/api`.

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| GET | `/pipeline` | API key |
| GET | `/products` | Public |
| GET | `/products/:id` | Public |
| POST | `/products` | Public |
| PUT / PATCH | `/products/:id` | Public |
| DELETE | `/products/:id` | Public |

Protected requests require `x-api-key`. Local default: `development-key` (set in `.env`). The API key is for demonstrating the guard, not production authentication.

## Verification

```powershell
npm run build
npm test -- --runInBand
npm run api:check
```

CI runs the build and automated tests on pull requests. The smoke check also verifies that the original storefront pages are served and that all four original catalogue products appear.

## Structure

- `storefront/` — original LAB9 HTML pages, JavaScript and SVG product images
- `src/` — NestJS modules, controllers, DTOs and request-pipeline components
- `test/` — automated request-pipeline tests
- `scripts/check-api.mjs` — VS Code-friendly API and storefront smoke check
