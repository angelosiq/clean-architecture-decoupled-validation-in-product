# Clean Architecture: Decoupled Validation in Product — Implementation Plan (TDD)

> Plan for [0004-1-clean-architecture-decoupled-validation-in-product.md](./0004-1-clean-architecture-decoupled-validation-in-product.md).

## Context

PBI `0004-1` requires removing the inline `if/else` validation from `Product` and
delegating it to a dedicated Yup validator behind a factory — replicating the
**Validator Pattern / Validation Factory** the course already uses for `Customer`.
This is a refactor: the entity must keep rejecting the same invalid data; only the
*how* changes. Per the design decision, `ProductB` is refactored too, sharing a
single product validator.

Today `Product`/`ProductB` hand-roll `validate()` (name required, price ≥ 0, context
`"product"`) and accumulate errors into the inherited `Notification`. We reuse the
existing `ValidatorInterface`, mirror `CustomerYupValidator`/`CustomerValidatorFactory`,
and create nothing in `@shared`.

This plan follows **Test-Driven Development**: failing test first (Red), minimum code
to pass (Green), then refactor — with the existing entity specs as the regression net.

### Confirmed decisions

1. **One shared product validator** for both `Product` and `ProductB` (rules are identical).
2. Validator targets `ProductInterface & { notification: Notification }` so it stays
   decoupled from the concrete classes and works for both entities.
3. Rules: `name` → `yup.string().required("Name is required")`; `price` →
   `yup.number().min(0, "Price must be greater than zero")`; `abortEarly:false`; context `"product"`.
4. **No `id` rule** in the product validator — id keeps being validated by `UUID`/`setId` (context `"uuid"`).
5. The validator gets its own isolated unit spec (real `Notification` + stub), since an
   invalid entity can't be constructed (the constructor throws).

### What already exists (reuse — do not recreate)

| Component | Location |
| --- | --- |
| `ValidatorInterface<T>` (`validate(entity)`) | `src/domain/@shared/validator/validator.interface.ts` |
| Pattern to copy (yup schema → `validateSync(abortEarly:false)` → push to `notification`) | `src/domain/customer/validator/customer.yup.validator.ts` |
| Factory pattern to copy | `src/domain/customer/factory/customer.validator.factory.ts` |
| Entity delegation pattern (`Factory.create().validate(this)`) | `src/domain/customer/entity/customer.ts` |
| `Notification` (`addError`, `hasErrors`, `getErrors`) | `src/domain/@shared/notification/notification.ts` |
| `ProductInterface` (`id`/`name`/`price` getters) | `src/domain/product/entity/product.interface.ts` |
| `yup@^0.32.11` | `package.json` (already installed) |

### Blast radius (verified)

- Only `Product.validate()` and `ProductB.validate()` change bodies; constructors,
  getters, `changeName`/`changePrice`, and the `NotificationError` throw on `hasErrors()`
  are untouched. Public behavior is identical.
- `ProductB.get price()` doubles `_price`; the validator reads the getter. Doubling is
  sign-preserving, so `min(0)` rejects the same negatives as `_price < 0` today.
- Regression suites that must stay green: `product.spec.ts`, `product-b.spec.ts`,
  `product.factory.spec.ts`, `product.service.spec.ts`, and the product e2e — all use
  valid inputs or already expect failure on invalid.

---

## TDD Cycles

Test runner: **Jest** (+ `tsc --noEmit` via `npm test`). Focused runs: `npx jest <path>`.
Shared fixture uuid: `550e8400-e29b-41d4-a716-446655440000`.

### Cycle 1 — ProductYupValidator (test-first)

**RED** — create `src/domain/product/validator/product.yup.validator.spec.ts`. Drive the
class with a real `Notification` + a plain stub (no entity, so no constructor throw):

```ts
import Notification from "../../@shared/notification/notification";
import ProductYupValidator from "./product.yup.validator";

const validUuid = "550e8400-e29b-41d4-a716-446655440000";
const stub = (name: string, price: number) => ({
  id: validUuid, name, price, notification: new Notification(),
});

describe("ProductYupValidator unit tests", () => {
  it("should not add errors for a valid product", () => {
    const p = stub("Product 1", 100);
    new ProductYupValidator().validate(p);
    expect(p.notification.hasErrors()).toBe(false);
  });

  it("should add 'Name is required' when name is empty", () => {
    const p = stub("", 100);
    new ProductYupValidator().validate(p);
    expect(p.notification.getErrors()).toContainEqual({
      context: "product", message: "Name is required",
    });
  });

  it("should add 'Price must be greater than zero' when price is negative", () => {
    const p = stub("Product 1", -1);
    new ProductYupValidator().validate(p);
    expect(p.notification.getErrors()).toContainEqual({
      context: "product", message: "Price must be greater than zero",
    });
  });

  it("should accumulate name and price errors at once", () => {
    const p = stub("", -1);
    new ProductYupValidator().validate(p);
    expect(p.notification.getErrors().length).toBe(2);
  });
});
```

**GREEN** — create `src/domain/product/validator/product.yup.validator.ts`:

```ts
import * as yup from "yup";
import ValidatorInterface from "../../@shared/validator/validator.interface";
import Notification from "../../@shared/notification/notification";
import ProductInterface from "../entity/product.interface";

export type ValidatableProduct = ProductInterface & { notification: Notification };

export default class ProductYupValidator
  implements ValidatorInterface<ValidatableProduct>
{
  validate(entity: ValidatableProduct): void {
    try {
      yup
        .object()
        .shape({
          name: yup.string().required("Name is required"),
          price: yup.number().min(0, "Price must be greater than zero"),
        })
        .validateSync(
          { name: entity.name, price: entity.price },
          { abortEarly: false }
        );
    } catch (errors) {
      const e = errors as yup.ValidationError;
      e.errors.forEach((error) => {
        entity.notification.addError({ context: "product", message: error });
      });
    }
  }
}
```

Run `npx jest src/domain/product/validator` → green.

### Cycle 2 — ProductValidatorFactory (test-first)

**RED** — `src/domain/product/factory/product.validator.factory.spec.ts`:

```ts
import ProductValidatorFactory from "./product.validator.factory";
import ProductYupValidator from "../validator/product.yup.validator";

it("should create a ProductYupValidator", () => {
  expect(ProductValidatorFactory.create()).toBeInstanceOf(ProductYupValidator);
});
```

**GREEN** — `src/domain/product/factory/product.validator.factory.ts`:

```ts
import ValidatorInterface from "../../@shared/validator/validator.interface";
import ProductYupValidator, {
  ValidatableProduct,
} from "../validator/product.yup.validator";

export default class ProductValidatorFactory {
  static create(): ValidatorInterface<ValidatableProduct> {
    return new ProductYupValidator();
  }
}
```

### Cycle 3 — Product delegates (regression-guarded)

Existing `src/domain/product/entity/product.spec.ts` is the behavior contract (incl. the
two accumulate tests). Replace the inline `if/else` in `validate()` with delegation:

```ts
import ProductValidatorFactory from "../factory/product.validator.factory";
// ...
validate(): void {
  ProductValidatorFactory.create().validate(this);
}
```

Keep everything else (constructor, `setId`, getters, change methods, `NotificationError`
throw). Run `npx jest src/domain/product/entity/product.spec.ts` → green.

### Cycle 4 — ProductB delegates

Apply the identical one-line delegation in `src/domain/product/entity/product-b.ts`
`validate()` (reusing the same `ProductValidatorFactory`); keep the `_price * 2` getter.
Run `npx jest src/domain/product/entity/product-b.spec.ts` → green.

### Cycle 5 — Full regression + README

- `npm test` → `tsc --noEmit` clean and **all** suites green.
- Update `README.md` with a short "Decoupled validation (Validator Factory)" note and the
  command to run product tests (`npx jest src/domain/product`). (PBI deliverable #2.)

---

## Files to touch

| Action | File |
| --- | --- |
| Create (test first) | `src/domain/product/validator/product.yup.validator.spec.ts` |
| Create | `src/domain/product/validator/product.yup.validator.ts` |
| Create (test first) | `src/domain/product/factory/product.validator.factory.spec.ts` |
| Create | `src/domain/product/factory/product.validator.factory.ts` |
| Modify | `src/domain/product/entity/product.ts` (`validate()` → delegate) |
| Modify | `src/domain/product/entity/product-b.ts` (`validate()` → delegate) |
| Modify | `README.md` |

## Verification

- `npx jest src/domain/product/validator src/domain/product/factory` — validator + factory unit tests green.
- `npx jest src/domain/product` — Product/ProductB still reject empty name / negative price and accumulate both errors (regression intact).
- `npm test` — `tsc --noEmit` clean and **all** Jest suites green.

## Acceptance criteria (from PBI 0004-1)

- [ ] `ProductYupValidator` implements `ValidatorInterface` and populates the `Notification`.
- [ ] `Product` (and `ProductB`) no longer validate inline — they delegate via `ProductValidatorFactory`.
- [ ] External behavior unchanged: all existing product tests pass.
- [ ] README documents how to run the tests.
