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
- PostgreSQL
- Git

**Optional:** Docker Desktop and Docker Compose can be used to run PostgreSQL locally. Docker is not required if you already have a PostgreSQL instance available.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/diaamohamed26/service-request-backend.git
cd service-request-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and configure your database connection and JWT secret.

Do not commit `.env` or real secrets.

### 4. Start PostgreSQL

**Option A: Using Docker Compose (optional)**

```bash
docker compose up -d
```

The default local database connection uses PostgreSQL on port `5435`.

**Option B: Using an existing PostgreSQL installation**

Make sure PostgreSQL is running and update the database connection string in `.env` to match your local database configuration.

### 5. Generate Prisma Client and apply migrations

```bash
npx prisma7 generate
npx prisma7 migrate deploy
```

### 6. Seed the database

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

### 7. Run the application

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
- A provider can have only one active accepted request at a time.
- Only the assigned provider can complete an accepted request.
- Only the customer who created a request can cancel it while it is pending.
- Invalid status transitions are rejected.
- Customers can only view their own requests.
- Providers can view pending requests and requests assigned to them.

## Concurrency Handling and Preventing Duplicate Assignments

The application uses PostgreSQL transactions and row-level locking to protect provider assignments from race conditions.

### 1. Provider row locking

Both the request acceptance operation and provider availability update operation use PostgreSQL:

```sql
SELECT "id"
FROM "users"
WHERE "id" = $1
FOR UPDATE;
```

The `FOR UPDATE` lock ensures that concurrent operations involving the same provider are serialized within their database transactions.

This protects against situations where:
- A provider's availability changes while accepting a request.
- The same provider attempts to accept two different requests simultaneously.
- Multiple acceptance requests target the same request.

### 2. Availability and active-request validation

After acquiring the provider lock, the acceptance operation checks that:

- The provider exists and has the `SERVICE_PROVIDER` role.
- The provider is currently available.
- The provider does not already have another accepted request.

The availability update operation uses the same provider-row locking strategy, preventing it from changing concurrently with an acceptance operation without proper serialization.

### 3. Conditional request update

The request is updated only if it is still `PENDING` and has no assigned provider.

This prevents repeated or concurrent acceptance attempts from assigning the same request more than once.

### 4. Database-level protection

A partial unique PostgreSQL index provides an additional guarantee:

```sql
CREATE UNIQUE INDEX "one_active_request_per_provider"
ON "service_requests" ("providerId")
WHERE "providerId" IS NOT NULL
AND "status" = 'ACCEPTED';
```

This ensures that a provider cannot have multiple accepted requests, even if an unexpected application-level race occurs.

Conflicting assignments return HTTP `409 Conflict`.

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

### Concurrency Test Coverage

The end-to-end tests cover:

- Simultaneous attempts by multiple providers to accept the same request.
- Availability changes occurring concurrently with request acceptance.
- One provider attempting to accept two different requests simultaneously.
- Repeated acceptance attempts for the same request.
- Attempts by unavailable providers to accept requests.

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
