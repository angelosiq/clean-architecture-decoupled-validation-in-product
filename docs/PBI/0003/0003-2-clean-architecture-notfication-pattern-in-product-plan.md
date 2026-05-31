# Clean Architecture: Notification Pattern in Product — Implementation Plan (TDD)

> Plan for [0003-1-clean-architecture-notification-pattern-in-product.md](./0003-1-clean-architecture-notification-pattern-in-product.md).

## Context

PBI `0003-1` requires refactoring the **Product** entity's validation from **immediate exception throwing** (which stops at the first broken rule) to the **Notification Pattern**: an error-accumulating container so the entity reports **all** inconsistencies at once. The entity is invalid only if its notification holds errors. The mandated proof is a test that forces an empty `Name` **and** a negative `Price` and asserts the notification contains **both** errors.

Today `src/domain/product/entity/product.ts` throws on the first failure inside `validate()`, and its id is a `UUID` value object that throws `Invalid uuid`. The notification toolkit already exists and is used by **Customer** — we reuse it rather than inventing anything new.

This plan follows **Test-Driven Development**: write the failing test first (Red), implement the minimum to make it pass (Green), then refactor.

### Confirmed decisions

1. **`Product` extends `Entity`** (consistency with `Customer`), reusing the inherited `notification`.
2. **Push `_id: UUID` into `Entity`** so the id is a value object for *all* entities. `Entity` gains a `protected setId(id)` that builds the `UUID` and merges its notification errors into the entity's notification; `get id()` returns `this._id.getValue()`. `Customer` is migrated to this.
3. **The `UUID` value object adopts the Notification Pattern**: instead of throwing, it accumulates `Invalid uuid` into its own `notification` (which `setId` then merges up). This lets id + name + price errors surface together — the UUID business logic stays inside the value object.
4. **`Product`/`ProductB` hand-roll `validate()`** — no Yup, no new validator/factory; `validate()` checks name/price and adds errors to the inherited `notification` instead of throwing. **`Customer` keeps its existing Yup validator + factory unchanged.**
5. **Refactor `Product` + `ProductB`** (extend `Entity`, hand-rolled `validate()`) and **migrate `Customer`** to `setId` (Entity now holds `_id: UUID`); `Customer`'s Yup `validate()` is otherwise untouched.

### What already exists (reuse — do not recreate)

| Component | Location |
| --- | --- |
| `Notification` (`addError`, `hasErrors`, `getErrors`, `messages`) | `src/domain/@shared/notification/notification.ts` |
| `NotificationError extends Error` | `src/domain/@shared/notification/notification.error.ts` |
| `Entity` abstract base (holds `notification`, `_id`, `get id()`) | `src/domain/@shared/entity/entity.abstract.ts` |
| `UUID` value object | `src/domain/@shared/value-object/uuid.ts` |
| Pattern to copy (constructor → `validate()` → throw on `hasErrors()`) | `src/domain/customer/entity/customer.ts` |

### Blast radius (verified)

- **Only `Customer` extends `Entity`.** `Order`/`OrderItem` do **not**, so their `"o1"`/`"i1"`/`"123"` ids are unaffected.
- Once `Entity._id` becomes a `UUID`, every `new Customer(<non-uuid>, …)` starts failing. The success-path customer ids in the fixtures below must move to valid UUIDs:
  - `src/domain/customer/entity/customer.spec.ts`
  - `src/infrastructure/customer/repository/sequelize/customer.repository.spec.ts`
  - `src/usecase/customer/find/find.customer.unit.spec.ts`
  - `src/usecase/customer/find/find.customer.integration.spec.ts`
  - `src/infrastructure/order/repository/sequilize/order.repository.spec.ts` (the `new Customer` line only)
  - `src/domain/checkout/service/order.service.spec.ts` (the `new Customer` line only)
- **`Customer` keeps Yup**, so its id assertions stay green: an empty id still yields `customer: Id is required` (Yup) — now alongside `uuid: Invalid uuid` (UUID) — and the existing `customer.spec.ts` assertions still match as substrings, unchanged. Only the success-path ids change.
- **Unaffected:** `update.customer.unit.spec.ts` / `list.customer.unit.spec.ts` build via `CustomerFactory` (valid `uuid()`); `create.customer.usecase` uses `uuid()`; customer e2e goes through the use case.
- `product.factory.spec.ts` and `product.e2e.spec.ts` use valid inputs / expect HTTP `500` on invalid → stay green.

---

## TDD Cycles

Test runner: **Jest** (+ `tsc --noEmit` via `npm test`). Use `npx jest <path>` for focused suites; the full `npm test` is green after Cycle 4.

A shared valid uuid for fixtures: `550e8400-e29b-41d4-a716-446655440000` (use distinct valid UUIDs where two customers coexist).

### Cycle 1 — UUID value object → Notification Pattern

**RED** — rewrite `src/domain/@shared/value-object/uuid.spec.ts`: an invalid/empty uuid no longer throws; it accumulates into `notification`.

```ts
it("should create a valid uuid", () => {
  const uuid = UUID.create();
  expect(uuid.notification.hasErrors()).toBe(false);
});

it("should accumulate error when uuid is invalid", () => {
  const uuid = new UUID("not-a-uuid");
  expect(uuid.notification.hasErrors()).toBe(true);
  expect(uuid.notification.getErrors()).toContainEqual({
    context: "uuid",
    message: "Invalid uuid",
  });
});

it("should accumulate error when uuid is empty", () => {
  expect(new UUID("").notification.hasErrors()).toBe(true);
});
```

**GREEN** — in `uuid.ts`, add `public notification: Notification`; move the regex check into a `validate()` that calls `notification.addError({ context: "uuid", message: "Invalid uuid" })` instead of throwing. `create()`/`getValue()` are unchanged.

### Cycle 2 — Entity holds `UUID` + migrate Customer to `setId`

**Modify `entity.abstract.ts`** — `_id` becomes a `UUID`; centralize wrapping + error-lifting in `setId`:

```ts
import Notification from "../notification/notification";
import UUID from "../value-object/uuid";

export default abstract class Entity {
  protected _id!: UUID;
  public notification: Notification;

  constructor() {
    this.notification = new Notification();
  }

  protected setId(id: string): void {
    this._id = new UUID(id);
    this._id.notification.getErrors().forEach((e) => this.notification.addError(e));
  }

  get id(): string {
    return this._id.getValue();
  }
}
```

**Modify `customer.ts`** — replace `this._id = id;` with `this.setId(id);`. Everything else stays: its Yup `validate()` (via `CustomerValidatorFactory`) and the `hasErrors()` throw are untouched.

**Adapt fixtures** (behavior change: customer ids must be valid UUIDs). In the 6 files above, replace non-UUID customer ids (`"123"`, `"1"`, `"456"`, `"c1"`) with valid UUIDs (leave `Order`/`OrderItem` ids untouched). `customer.spec.ts` assertions are unchanged — the empty-id / empty-both error cases still match as substrings because Yup still emits `Id is required`.

Run `npx jest src/domain/customer src/usecase/customer src/infrastructure/customer src/domain/checkout src/infrastructure/order` → green.

### Cycle 3 — Product entity (hand-rolled validate)

**RED** — adapt `src/domain/product/entity/product.spec.ts`; keep the three "should throw…" cases (substrings `Invalid uuid` / `Name is required` / `Price must be greater than zero` are still present) and the change/create/reject-uuid cases. Add the **mandatory multi-error test**:

```ts
import NotificationError from "../../@shared/notification/notification.error";

it("should accumulate name and price errors", () => {
  expect.assertions(3);
  try {
    new Product(validUuid, "", -1);
  } catch (e) {
    const err = e as NotificationError;
    expect(err.errors.length).toBe(2);
    expect(err.errors).toContainEqual({ context: "product", message: "Name is required" });
    expect(err.errors).toContainEqual({ context: "product", message: "Price must be greater than zero" });
  }
});

it("should accumulate id, name and price errors together", () => {
  try {
    new Product("invalid", "", -1);
  } catch (e) {
    const err = e as NotificationError;
    expect(err.errors).toContainEqual({ context: "uuid", message: "Invalid uuid" });
    expect(err.errors).toContainEqual({ context: "product", message: "Name is required" });
    expect(err.errors).toContainEqual({ context: "product", message: "Price must be greater than zero" });
  }
});
```

**GREEN** — in `product.ts`, extend `Entity`, drop `_id`/`get id()` (inherited), keep `_name`/`_price`, and hand-roll `validate()` (same rules as today, but `addError` instead of `throw`):

```ts
export default class Product extends Entity implements ProductInterface {
  private _name: string;
  private _price: number;

  constructor(id: string, name: string, price: number) {
    super();
    this.setId(id); // merges any uuid error into the notification
    this._name = name;
    this._price = price;
    this.validate();
    if (this.notification.hasErrors()) {
      throw new NotificationError(this.notification.getErrors());
    }
  }

  validate(): void {
    if (this._name.length === 0) {
      this.notification.addError({ context: "product", message: "Name is required" });
    }
    if (this._price < 0) {
      this.notification.addError({ context: "product", message: "Price must be greater than zero" });
    }
  }

  // get name / get price, changeName / changePrice (call validate(), accumulate, no early throw)
}
```

No validator class or factory is created. Run `npx jest src/domain/product` then `npm test` → green.

### Cycle 4 — ProductB

**RED** — add `src/domain/product/entity/product-b.spec.ts` mirroring the Product multi-error test (note `get price()` doubles `_price`; `validate()` checks the raw `_price < 0`, exactly as today).

**GREEN** — apply the identical refactor to `src/domain/product/entity/product-b.ts` (extend `Entity`, `setId`, hand-rolled `validate()` checking `_name`/`_price`, throw `NotificationError`; keep the `_price * 2` getter). `product.factory.spec.ts` stays green (valid inputs only).

### Cycle 5 — Refactor + README

- `tsc --noEmit` clean; full suite green (Customer, Product, factories, use cases, integration, e2e, order/checkout).
- Update `README.md` with a short "Notification Pattern" note + the command to run the entity/value-object tests (`npx jest src/domain/product src/domain/@shared`). (PBI deliverable #2.)

---

## Files to touch

| Action | File |
| --- | --- |
| Modify (test first) | `src/domain/@shared/value-object/uuid.spec.ts` |
| Modify | `src/domain/@shared/value-object/uuid.ts` |
| Modify | `src/domain/@shared/entity/entity.abstract.ts` (`_id: UUID` + `setId`) |
| Modify | `src/domain/customer/entity/customer.ts` (`this._id = id` → `this.setId(id)`; Yup `validate` kept) |
| Modify (fixtures → valid UUIDs) | `customer.spec.ts`, `customer.repository.spec.ts`, `find.customer.unit.spec.ts`, `find.customer.integration.spec.ts`, `order.repository.spec.ts`, `order.service.spec.ts` |
| Modify (test first) | `src/domain/product/entity/product.spec.ts` |
| Modify | `src/domain/product/entity/product.ts` |
| Create (test first) | `src/domain/product/entity/product-b.spec.ts` |
| Modify | `src/domain/product/entity/product-b.ts` |
| Modify | `README.md` |

## Verification

- `npx jest src/domain/@shared/value-object/uuid.spec.ts` — invalid uuid accumulates (no throw).
- `npx jest src/domain/customer src/domain/checkout src/infrastructure` — Customer/order suites green after the UUID-id migration.
- `npx jest src/domain/product` — Product/ProductB accumulate name + price (+ id) errors; the multi-error test asserts the notification holds **both**.
- `npm test` — `tsc --noEmit` clean and **all** Jest suites green.

## Acceptance criteria (from PBI 0003-1)

- [ ] `Product`/`ProductB` add errors to a notification instead of throwing immediately; invalid only when the notification has errors.
- [ ] `Customer` migrated to `Entity._id: UUID` via `setId` (its id is now a `UUID` value object); its existing Yup validator is kept.
- [ ] All current business rules still enforced (name required, price ≥ 0, valid uuid).
- [ ] **Multiple Errors Test**: empty `Name` + negative `Price` → notification contains **both**.
- [ ] README updated with how to run the tests.
