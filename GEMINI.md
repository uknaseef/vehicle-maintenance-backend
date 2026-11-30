# Vehicle Maintenance Tracker – Backend Development Standards (`GEMINI.md`)

@AGENTS.md

This file defines the project-specific standards, architecture rules, and workflow conventions for the **Vehicle Maintenance Tracker** backend.

---

## 1. Tech Stack

- **Framework**: NestJS (`^12.x`, Node.js + TypeScript, ESM `"type": "module"`)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT Access Tokens + Refresh Tokens (revocable, hashed in DB)
- **API Style**: REST API with Swagger / OpenAPI (`@nestjs/swagger`)
- **Validation**: `class-validator` + `class-transformer`
- **Testing**: Vitest (`vitest run`) + Supertest (`test:e2e`)
- **Linting & Formatting**: Oxlint (`npm run lint`) + Prettier (`npm run format`)
- **Hosting Target**: Railway / Render

---

## 2. Architecture & Folder Structure

Follow clean, modular NestJS architecture:

```text
src/
├── common/             # Shared decorators, filters, guards, interceptors, pipes, utils
├── config/             # App & environment configuration and validation schemas
├── prisma/             # PrismaModule and PrismaService (global DB access)
├── modules/            # Domain feature modules (isolated, cohesive)
│   ├── auth/           # Registration, login, token refresh, logout, JWT strategies/guards
│   └── users/          # User profile and user preferences
├── app.module.ts
└── main.ts
```

### Separation of Concerns
- **Controllers**: Handle HTTP routing, request parsing, Swagger decorators, and delegating to services. Keep controllers thin—no business logic or direct Prisma calls.
- **Services**: Contain business logic and coordinate with `PrismaService` or other services.
- **DTOs**: Define and validate request payloads (`create-*.dto.ts`, `update-*.dto.ts`) and response shapes. Never pass raw request bodies or raw Prisma entities directly across boundaries when sensitive fields exist.

---

## 3. Coding Standards & Naming Conventions

- **Files & Folders**: `kebab-case` (e.g., `auth.controller.ts`, `refresh-token.dto.ts`).
- **Classes, Interfaces, Types, Enums**: `PascalCase` (e.g., `AuthService`, `JwtPayload`).
- **Variables, Properties, Functions**: `camelCase`.
- **Constants & Environment Variables**: `UPPER_SNAKE_CASE`.
- **TypeScript Strictness**:
  - Avoid `any`; use explicit types, interfaces, or `unknown` with type guards.
  - Add explicit return types on public service/controller methods.
  - Use early returns to keep nesting shallow.
- **Error Handling**:
  - Use NestJS built-in HTTP exceptions (`BadRequestException`, `UnauthorizedException`, `NotFoundException`, `ConflictException`, etc.).
  - Handle Prisma errors (e.g., unique constraint `P2002`) cleanly and return consistent JSON error responses via a global exception filter.

---

## 4. API, Validation & Documentation Rules

- **Global `ValidationPipe`**: Always enable `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
- **Swagger**: Every controller and DTO must include `@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiProperty` / `@ApiPropertyOptional`, and `@ApiBearerAuth` for protected routes.
- **Response Hygiene**: Never return `passwordHash`, `refreshTokenHash`, or internal tokens in API responses.

---

## 5. Database & Prisma Rules

- All schema changes must use Prisma migrations (`npx prisma migrate dev --name <migration_name>`). Never edit the database schema manually out-of-band.
- Always define explicit foreign keys, referential actions (`onDelete`), `@@index` on frequently queried columns (e.g., `email`, `userId`), and `createdAt` / `updatedAt` timestamps.
- Use `PrismaService` cleanly with proper connection lifecycle hooks (`onModuleInit`, `onModuleDestroy`).

---

## 6. Security Practices

- **Secrets**: Never commit `.env` files or secrets. Keep `.env.example` up to date with placeholder values and validate all required env vars at startup.
- **Passwords & Tokens**:
  - Hash passwords with a strong one-way hash (`bcrypt` or `argon2`).
  - Hash refresh tokens before storing in PostgreSQL; rotate/revoke them on refresh and logout.
  - Keep access tokens short-lived (e.g., `15m`) and refresh tokens longer-lived (e.g., `7d`).
- **HTTP Hardening**: Enable `helmet` and configure `CORS` explicitly via environment variables.

---

## 7. Testing & Quality Checks

Before committing any feature or fix, verify:
```bash
npm run lint
npm run build
npm test
```
- Write unit tests (`*.spec.ts`) for services, guards, and helpers.
- Write integration/e2e tests (`test/*.e2e-spec.ts`) for API endpoints, auth flows, and validation errors.

---

## 8. Scope & Workflow Discipline

- **Avoid overengineering**: Implement only what is needed for the current phase; keep modules extensible for future phases (e.g., vehicles, maintenance logs, FCM notifications) without prematurely building them.
- **Conventional Commits**: Use clear commit messages (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).

