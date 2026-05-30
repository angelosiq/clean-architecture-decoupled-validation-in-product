# Implementation Plan — Product Use Cases (CRUD, TDD)

## Context

The task in [0001-clean-architecture-product-use-cases.md](./0001-clean-architecture-product-use-cases.md) requires replicating the Customer use-case pattern for the **Product** entity: the 4 CRUD use cases (Create, Find, List, Update), each with **unit** and **integration** tests, plus a README explaining how to run them.

The Product domain already exists (`src/domain/product/`, `src/infrastructure/product/`) — entity, repository interface, Sequelize repository + model. Only the `src/usecase/product` layer and its tests are missing, and there is no README yet.

This plan is executed **test-first (TDD)** throughout: tests precede implementation in every step, driven through red → green → refactor cycles.

## Goal

Replicate the Customer use-case pattern (`src/usecase/customer/`) for the Product entity, built test-first, with complete unit + integration coverage for all 4 use cases, and a README documenting how to run the tests.

## Environment setup (do this first)

The project pins no Node version, but `package-lock.json` pins the native module `sqlite3@5.0.2`, whose prebuilt binaries only cover up to Node 16. Decision: target **Node 16 LTS**. The lockfile stays **fully unchanged** — the id value object is hand-rolled with a Node built-in, so no dependency is added.

Verified machine state: **nvm is already installed** (v0.40.4 at `~/.nvm`); active Node is v24.15.0; `node_modules` not yet present.

Steps:

1. nvm is present — no nvm install required. (If it were missing: `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.4/install.sh | bash`, then reload the shell.)
2. `nvm install 16 && nvm use 16` (installs latest Node 16 LTS, e.g. 16.20.2).
3. Pin the version for the project: create `.nvmrc` containing `lts/gallium` (Node 16) so `nvm use` selects it automatically.
4. `npm ci` — installs exact lockfile versions; `sqlite3@5.0.2` prebuilds resolve cleanly on Node 16 (no native compilation).
5. Sanity-check the baseline before writing any code: `npm test` (runs `tsc --noEmit && jest`) — the existing Customer/Product suites must pass on Node 16. Only then begin TDD.

All subsequent `npm`/`jest` commands assume Node 16 is active (`nvm use` in the project dir).

## Guiding principle: TDD

Every unit of work follows the **Red → Green → Refactor** loop — never write production code before a failing test demands it:

1. **Red** — write the smallest failing test for the next behavior; run it and watch it fail (initially it fails to compile because the code doesn't exist yet — a valid first red).
2. **Green** — write the minimal code to make the test pass; run and confirm green.
3. **Refactor** — clean up names/structure while keeping the suite green.

Each use case goes through this loop twice: first the **unit** test (mocked repository, drives the use-case logic), then the **integration** test (real repository + in-memory SQLite, drives persistence wiring). Run tests at every red and green step.

## Domain refactoring (do before the use cases, also test-first)

Introduce a hand-rolled **`UUID` value object** as the id type. The entity owns id creation via a static factory method, while the constructor still accepts an id (wrapped into a `UUID`). This keeps repository hydration clean — `find`/`findAll` keep passing the stored id to the constructor, no setter hack.

No external dependency: `crypto.randomUUID()` is a Node built-in (since 14.17). On Node 16 there is **no global `crypto`** (that becomes a default global only from Node 19/20), so the VO must `import crypto from "crypto"`. `crypto.randomUUID()` returns a canonical lowercase hyphenated v4 uuid that matches the validation regex, and ids round-trip as plain strings via `getValue()`.

1. **Create the `UUID` value object** — `src/domain/@shared/value-object/uuid.ts` (new `value-object` folder under `@shared`, mirroring the per-aggregate VO convention of `src/domain/customer/value-object/address.ts`):

   ```ts
   import crypto from "crypto"; // Node 16 has no global `crypto`; import the built-in module

   export default class UUID {
     private value: string;

     constructor(uuid: string) {
       if (
         !uuid ||
         !uuid.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
       ) {
         throw new Error("Invalid uuid");
       }
       this.value = uuid;
     }

     static create() {
       return new UUID(crypto.randomUUID());
     }

     getValue() {
       return this.value;
     }
   }
   ```

   Add a `uuid.spec.ts` beside it (TDD for the VO): `UUID.create().getValue()` returns a valid uuid; `new UUID("not-a-uuid")` and `new UUID("")` both throw `"Invalid uuid"`.

2. **Product entity** (`src/domain/product/entity/product.ts`) — `_id` becomes a `UUID`; the constructor wraps the incoming id; add a static creator:

   ```ts
   import UUID from "../../@shared/value-object/uuid";

   private _id: UUID;

   constructor(id: string, name: string, price: number) {
     this._id = new UUID(id);          // wrap an existing/persisted id
     this._name = name;
     this._price = price;
     this.validate();
   }

   static createProduct(name: string, price: number): Product {
     return new Product(UUID.create().getValue(), name, price);   // mint a fresh id
   }

   get id(): string {
     return this._id.getValue();        // keeps ProductInterface's `get id(): string`
   }
   ```

   In `validate()`, drop the manual `this._id.length === 0` check (the `UUID` VO now owns id validity); keep the name/price checks.

3. **ProductB entity** (`src/domain/product/entity/product-b.ts`) — same pattern: `_id: UUID`, constructor wraps id, `get id()` returns `this._id.getValue()`, static `createProductB(name, price)`, and drop the manual id check in `validate()`.

4. **ProductFactory** (`src/domain/product/factory/product.factory.ts`) — use the static creators: case `"a"` → `Product.createProduct(name, price)`, case `"b"` → `ProductB.createProductB(name, price)` (remove the local `uuid()` calls / unused `uuid` import).

5. **Repository — no change required** (`src/infrastructure/product/repository/sequelize/product.repository.ts`): `find`/`findAll` keep reconstructing with `new Product(model.id, model.name, model.price)` (the id wraps into a `UUID`); `create`/`update` keep using `entity.id` (a string via the getter). The stored id and the reconstructed id are the same plain string (via `getValue()`), so they round-trip exactly — the integration tests confirm this end to end.

6. **Update existing specs to the new design** (TDD red→green for the refactor). The VO validates UUID format, so the existing specs' short ids (`"1"`, `"2"`, `"123"`) are **no longer valid** and must be replaced with real uuids:
   - `src/domain/product/entity/product.spec.ts`: replace `new Product("123", ...)` with a valid uuid string (or `UUID.create().getValue()`). The "should throw error when id is empty" test now expects `"Invalid uuid"` (thrown by the `UUID` constructor for an empty/invalid value).
   - `src/infrastructure/product/repository/sequelize/product.repository.spec.ts`: replace the hardcoded `"1"`/`"2"` ids and the `toStrictEqual({ id: "1", ... })` assertions — generate ids via the entity (e.g. capture `product.id`) instead of literals; keep `findAll` comparing entities with `toEqual`.
   - `src/domain/product/factory/product.factory.spec.ts`: assertions still hold (`product.id` defined, correct `constructor.name`). Verify green.

## Existing building blocks to reuse (do not recreate)

- Entity (after refactor above): `src/domain/product/entity/product.ts` — `Product(id, name, price)` (id wrapped into the in-repo `UUID` VO), static `Product.createProduct(name, price)`, `changeName()`, `changePrice()`, `validate()`.
- Repo contract: `src/domain/product/repository/product-repository.interface.ts` (extends shared `RepositoryInterface<Product>` → `create/update/find/findAll`).
- Repo impl: `src/infrastructure/product/repository/sequelize/product.repository.ts` and model `product.model.ts`.
- In-repo `UUID` value object at `src/domain/@shared/value-object/uuid.ts` (created in the refactoring above; no dependency — uses Node's built-in `crypto.randomUUID()`).

## New directory layout

```
src/usecase/product/
  create/  create.product.dto.ts | .usecase.ts | .unit.spec.ts | .integration.spec.ts
  find/    find.product.dto.ts   | .usecase.ts | .unit.spec.ts | .integration.spec.ts
  list/    list.product.dto.ts   | .usecase.ts | .unit.spec.ts | .integration.spec.ts
  update/  update.product.dto.ts | .usecase.ts | .unit.spec.ts | .integration.spec.ts
```

16 files total (mirrors `src/usecase/customer/`, but adds an integration spec to every use case as the task requires both kinds for each).

## Use case specifications

DTOs use the Product shape `{ id, name, price }` (no value objects, unlike Customer's address).

| Use case | Input DTO | Output DTO | Logic |
|---|---|---|---|
| Create | `{ name, price }` | `{ id, name, price }` | `Product.createProduct(input.name, input.price)` (mints a UUID) → `repo.create` → return mapped fields. |
| Find | `{ id }` | `{ id, name, price }` | `repo.find(input.id)` → map. |
| List | `{}` (empty) | `{ products: { id, name, price }[] }` | `repo.findAll()` → `OutputMapper.toOutput()` (inner-class mapper, mirroring `list.customer.usecase.ts`). |
| Update | `{ id, name, price }` | `{ id, name, price }` | `repo.find(input.id)` → `changeName` + `changePrice` → `repo.update` → map. |

Pattern source files to copy structure from:

- `src/usecase/customer/create/create.customer.usecase.ts` / `create.customer.dto.ts`
- `src/usecase/customer/find/find.customer.usecase.ts`
- `src/usecase/customer/list/list.customer.usecase.ts` (note the `OutputMapper` inner class + `{ products: [...] }` envelope)
- `src/usecase/customer/update/update.customer.usecase.ts`

> Note: Create calls `Product.createProduct(input.name, input.price)` rather than `ProductFactory.create`, because `ProductFactory.create` requires a `type` ("a"/"b") argument that the basic CRUD DTO does not carry. The static creator mints the id via the `UUID` VO, so no id handling leaks into the use case. The factory remains available if typed products are needed later.

## TDD execution order (step by step)

Do the domain refactoring first, then implement one full use case before starting the next.

**0. Domain refactoring** (do first) — per the "Domain refactoring" section: create the `UUID` VO + its `uuid.spec.ts`, update the existing entity/factory/repository specs to the `UUID`-VO design (real-uuid ids, `Product.createProduct`, `getValue()`) as the red step, then change `Product`, `ProductB`, and `ProductFactory` to green (the repository needs no change). `npm test` must be fully green before starting the use cases.

**1. Create**

- Red: write `create.product.unit.spec.ts` — mock repo, assert output `{ id: expect.any(String), name, price }`, plus an error case (`price < 0` → entity throws `"Price must be greater than zero"`; empty name → `"Name is required"`). Run → fails to compile (use case missing).
- Green: add `create.product.dto.ts` + `create.product.usecase.ts`; run → green.
- Red→Green: add `create.product.integration.spec.ts` (real `ProductRepository`, in-memory SQLite); run → green.
- Refactor.

**2. Find** → **3. List** → **4. Update**: same loop each time (unit spec red → use case + DTO green → integration spec green → refactor), using the per-use-case test details below.

## Test details

**Unit tests** (`.unit.spec.ts`) — mock the repository, mirroring `create.customer.unit.spec.ts`:

```ts
const MockRepository = () => ({
  find: jest.fn(), findAll: jest.fn(), create: jest.fn(), update: jest.fn(),
});
```

- Create: happy path + validation errors (above).
- Find: `find` mock resolves a `Product`; assert mapped output (optionally an error-when-not-found case).
- List: `findAll` mock resolves several products; assert `{ products: [...] }`.
- Update: `find` mock resolves a product; assert `update` called and updated values returned.

**Integration tests** (`.integration.spec.ts`) — real `ProductRepository` against in-memory SQLite, mirroring `find.customer.integration.spec.ts`:

```ts
beforeEach(async () => {
  sequelize = new Sequelize({ dialect: "sqlite", storage: ":memory:", logging: false, sync: { force: true } });
  await sequelize.addModels([ProductModel]);
  await sequelize.sync();
});
afterEach(async () => { await sequelize.close(); });
```

- Create: execute → assert returned fields; verify row persisted.
- Find: seed a product via `repo.create`, execute, assert output.
- List: seed 2 products, execute, assert both returned.
- Update: seed a product, execute with new name/price, assert persisted changes.

Tests run with the existing config — `npm test` (runs `tsc --noEmit && jest`), `@swc/jest` transform, no extra setup. During TDD use targeted runs (e.g. `npx jest src/usecase/product/create`) for fast feedback.

## README

Create `README.md` at the repo root with: project summary; prerequisites — **Node 16 LTS via nvm** (`nvm install`/`nvm use` reads the `.nvmrc`), then `npm ci` against the unchanged lockfile; and how to run tests (`npm test`, plus targeting Product specs, e.g. `npx jest src/usecase/product`).

## Verification

1. `nvm use` (selects Node 16 from `.nvmrc`); `npm ci` succeeds against the unchanged lockfile with no native build errors for `sqlite3@5.0.2` (no new dependency to resolve).
2. `npm test` — TypeScript compiles with no errors and all Jest suites pass: the new `UUID` VO spec, the refactored domain/factory/repository specs, plus the 8 new Product use-case spec files.
3. Targeted check: `npx jest src/usecase/product` — confirm 4 unit + 4 integration suites are green; the integration suites confirm UUID round-trips through persistence.
4. Confirm all code is on the `main` branch (submission rule).
