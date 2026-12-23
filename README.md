# Service Request Backend

A REST API built with **NestJS, TypeScript, PostgreSQL, and Prisma**. It supports customer service requests and service-provider assignment, with authentication, role-based authorization, request lifecycle management, and database-level protection against duplicate active assignments.

## Technology Stack

- Node.js and NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- JWT authentication with Passport
- Vitest for unit and end-to-end testing
- Swagger for API documentation

## Prerequisites

- Node.js
- npm
- Docker Desktop
- Git

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and configure your local database connection and JWT secret.

Do not commit `.env` or real secrets.

### 3. Start PostgreSQL

```bash
docker compose up -d
```

The default local database connection uses PostgreSQL on port `5435`.

### 4. Generate Prisma Client and apply migrations

```bash
npx prisma7 generate
npx prisma7 migrate deploy
```

### 5. Seed the database

```bash
npx prisma7 db seed
```

The seed creates development accounts for testing.

| Role | Email |
|---|---|
| Customer | customer@example.com |
| Service Provider | provider@example.com |
| Service Provider | provider2@example.com |

Seeded development accounts use the password `Test12345!`. These credentials are for local assessment testing only.

### 6. Run the application

```bash
npm run start:dev
```

API base URL:

`http://localhost:3000/api`

Swagger documentation:

`http://localhost:3000/api/docs`

## Authentication

Use the login endpoint to obtain a JWT access token. Include it in protected requests:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The API has two roles:

- **CUSTOMER:** Creates and manages their own requests.
- **SERVICE_PROVIDER:** Manages availability and accepts or completes assigned requests.

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/login` | Authenticate and obtain a token | Public |
| PATCH | `/providers/me/availability` | Update provider availability | Service Provider |
| POST | `/requests` | Create a service request | Customer |
| GET | `/requests` | List requests visible to the authenticated user | Authenticated |
| POST | `/requests/:id/accept` | Accept a pending request | Service Provider |
| POST | `/requests/:id/complete` | Complete an accepted request | Assigned Provider |
| POST | `/requests/:id/cancel` | Cancel a pending request | Requesting Customer |

Refer to Swagger for request schemas, response formats, and interactive API testing.

## Request Lifecycle and Business Rules

A request can have one of these statuses:

- `PENDING`
- `ACCEPTED`
- `COMPLETED`
- `CANCELLED`

Business rules:

- Only customers can create service requests.
- Only available service providers can accept pending requests.
- Only the assigned provider can complete an accepted request.
- Only the customer who created a request can cancel it while it is pending.
- Invalid status transitions are rejected.
- Customers can only view their own requests.
- Providers can view pending requests and requests assigned to them.

## Preventing Duplicate Provider Assignments

The acceptance operation uses a database transaction and a conditional update. The request is updated only if it is still pending and unassigned.

A partial unique PostgreSQL index provides an additional database-level guarantee:

```sql
CREATE UNIQUE INDEX "one_active_request_per_provider"
ON "service_requests" ("providerId")
WHERE "providerId" IS NOT NULL
AND "status" = 'ACCEPTED';
```

This prevents a provider from having more than one accepted request at a time, including when concurrent requests attempt to assign work to the same provider.

A conflicting assignment returns HTTP `409 Conflict`.

## Testing

Run unit tests:

```bash
npm test
```

Run end-to-end tests:

```bash
npm run test:e2e
```

Run lint:

```bash
npm run lint
```

Run TypeScript type checking:

```bash
npx tsc --noEmit
```

Build the application:

```bash
npm run build
```

End-to-end tests use the configured PostgreSQL database. Ensure the database is running and migrations and seed data have been applied before running them.

## Assumptions and Scope

- Customer and provider accounts are seeded; registration and password recovery are outside the requested scope.
- No frontend or cloud deployment is included because the assessment focuses on backend functionality.
- A provider may have one accepted request at a time. Completing the request releases the provider for another assignment.
- Request coordinates are validated as latitude and longitude values.
- The project is an assessment implementation. A production deployment would require production-grade secrets, HTTPS, and appropriate operational monitoring and security controls.

## AI Assistance Disclosure

AI assistance was used during development for implementation guidance, debugging, test development, and documentation. The resulting code and behavior were reviewed and tested as part of the assessment work.

## License

This project was created for a technical assessment.