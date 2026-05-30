# FC Clean Architecture

TypeScript sample project demonstrating Clean Architecture with domain entities, infrastructure adapters (Sequelize + SQLite), and application use cases. Includes Customer and Product CRUD use cases with unit and integration tests.

## Prerequisites

- [nvm](https://github.com/nvm-sh/nvm) (Node Version Manager)
- **Node 16 LTS** — required because `sqlite3@5.0.2` in the lockfile only ships prebuilt binaries up to Node 16

## Setup

```bash
# Use the Node version pinned in .nvmrc (Node 16 / lts/gallium)
nvm install
nvm use

# Install exact dependencies from package-lock.json
npm ci
```

## Running tests

Run the full suite (TypeScript check + Jest):

```bash
npm test
```

Run only Product use-case tests:

```bash
npx jest src/usecase/product
```

Run a single use case (example):

```bash
npx jest src/usecase/product/create
```

## Project structure

- `src/domain/` — entities, value objects, factories, repository interfaces
- `src/infrastructure/` — Sequelize repositories, API, presenters
- `src/usecase/` — application use cases (Customer, Product CRUD)

## Development server

```bash
npm run dev
```

Starts the Express API via nodemon (`src/infrastructure/api/server.ts`).
