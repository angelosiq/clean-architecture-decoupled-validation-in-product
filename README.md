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

Run the entity and value-object tests (Notification Pattern):

```bash
npx jest src/domain/product src/domain/@shared
```

## Notification Pattern

Entities validate themselves by **accumulating** errors instead of throwing on
the first broken rule. Each entity carries a `notification` (see
`src/domain/@shared/notification/`); `validate()` adds an error per violated
rule, and the entity is considered invalid only when
`notification.hasErrors()`. The constructor throws a single `NotificationError`
holding **all** collected errors at once.

This applies to `Product`/`ProductB` and to the shared `UUID` value object,
whose id error is lifted into the owning entity's notification via
`Entity.setId`. So an invalid id, an empty name, and a negative price all
surface together rather than one at a time. `Customer` follows the same
pattern using its Yup validator.

## Decoupled validation (Validator Factory)

Both `Product` and `ProductB` delegate validation to a dedicated Yup validator
(`ProductYupValidator`) created through `ProductValidatorFactory`, mirroring
the pattern already used for `Customer`. The entities' `validate()` methods
contain a single delegation call; all rules live in the validator class. This
keeps entities free of validation logic and makes the rules easy to swap or
extend independently.

Run the product domain tests (validator + factory + entities):

```bash
npx jest src/domain/product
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
