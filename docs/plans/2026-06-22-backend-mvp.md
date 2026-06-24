# Shared Account Backend MVP Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a deployable backend where multiple devices can sign in to one account and manage the same asset data.

**Architecture:** A NestJS REST API owns authentication and business data, PostgreSQL persists server-authoritative records, and every business query is scoped by the authenticated user ID. Refresh tokens are device-specific; the existing Flutter Drift database can later become a read cache without changing the ownership model.

**Tech Stack:** Node.js, TypeScript, NestJS, Prisma, PostgreSQL, JWT, Argon2, Jest/Supertest, Docker

---

### Task 1: Project and Test Harness

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.build.json`
- Create: `nest-cli.json`
- Create: `src/main.ts`
- Create: `src/app.module.ts`
- Create: `test/jest-e2e.json`

**Steps:**
1. Declare runtime, build, lint, and test dependencies.
2. Install dependencies and confirm Jest can discover the test suite.
3. Add the minimal Nest application bootstrap with global validation and `/api/v1` prefix.
4. Run the build and record the initial result.

### Task 2: PostgreSQL Domain Schema

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/migrations/0001_init/migration.sql`
- Create: `src/database/prisma.service.ts`
- Create: `src/database/prisma.module.ts`
- Test: `test/schema.test.ts`

**Steps:**
1. Write a failing schema contract test for UUID IDs, decimal money, user ownership, timestamps, versions, and soft deletion.
2. Run the test and verify the missing schema failure.
3. Define User, RefreshToken, Person, AssetType, Asset, AssetHolding, AssetChange, LiabilityType, Liability, Expense, and Snapshot models.
4. Run the schema test and Prisma validation.

### Task 3: Registration and Login

**Files:**
- Create: `src/auth/auth.module.ts`
- Create: `src/auth/auth.controller.ts`
- Create: `src/auth/auth.service.ts`
- Create: `src/auth/dto/register.dto.ts`
- Create: `src/auth/dto/login.dto.ts`
- Create: `src/auth/jwt-auth.guard.ts`
- Create: `src/auth/current-user.decorator.ts`
- Test: `src/auth/auth.service.spec.ts`

**Steps:**
1. Write failing tests for normalized email registration, password hashing, duplicate email rejection, invalid password rejection, and device-specific refresh tokens.
2. Run tests and verify they fail because the service is absent.
3. Implement the smallest authentication service and controller that satisfy the tests.
4. Run the focused tests and then the complete suite.

### Task 4: User-Scoped Asset API

**Files:**
- Create: `src/assets/assets.module.ts`
- Create: `src/assets/assets.controller.ts`
- Create: `src/assets/assets.service.ts`
- Create: `src/assets/dto/create-asset.dto.ts`
- Create: `src/assets/dto/update-asset.dto.ts`
- Test: `src/assets/assets.service.spec.ts`

**Steps:**
1. Write failing tests proving create/list/read/update/delete always include the authenticated user ID.
2. Write a failing test for optimistic version conflicts.
3. Implement user-scoped CRUD, decimal serialization, soft deletion, and version checks.
4. Run focused and complete tests.

### Task 5: Operations and Documentation

**Files:**
- Create: `.env.example`
- Create: `.dockerignore`
- Create: `Dockerfile`
- Create: `compose.yaml`
- Create: `src/health/health.controller.ts`
- Create: `README.md`

**Steps:**
1. Add a health endpoint suitable for Sealos probes.
2. Add local PostgreSQL configuration and a non-root production container.
3. Document setup, migrations, API scope, environment variables, and Sealos deployment.
4. Run tests, Prisma validation, lint, build, and Docker configuration validation.

