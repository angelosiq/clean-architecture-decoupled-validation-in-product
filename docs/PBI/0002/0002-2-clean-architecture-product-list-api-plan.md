# Clean Architecture: Product Listing API — Implementation Plan (TDD)

> Plan for [0002-1-clean-architecture-product-list-api.md](./0002-1-clean-architecture-product-list-api.md).

## Context

PBI `0002-1` requires exposing the **Product** entity over HTTP, mirroring the in-class **Customer** web layer. The domain entity, repository, Sequelize model, and **all Product use cases — including `ListProductUseCase`** — already exist. The only missing piece is the **API (Web) layer**: the routes, an XML presenter, and the Express wiring, plus an automated **E2E test**.

This plan follows **Test-Driven Development**: write the failing E2E test first (Red), implement the minimum to make it pass (Green), then refactor.

### Confirmed decisions
- **Endpoint scope:** `GET /product` **and** `POST /product`. The POST route lets the E2E test seed data through a real HTTP request, matching the Customer flow demonstrated in class.
- **Response format:** JSON **and** XML, via `res.format()` content negotiation backed by a `ProductPresenter.listXML()`, mirroring `CustomerPresenter`.

### What already exists (reuse — do not recreate)
| Component | Location |
| --- | --- |
| `ListProductUseCase` | `src/usecase/product/list/list.product.usecase.ts` |
| List DTOs (`OutputListProductDto = { products: {id,name,price}[] }`) | `src/usecase/product/list/list.product.dto.ts` |
| `CreateProductUseCase` (input `{name, price}`, output `{id, name, price}`) | `src/usecase/product/create/create.product.usecase.ts` |
| `ProductRepository` (`findAll`, `create`) | `src/infrastructure/product/repository/sequelize/product.repository.ts` |
| `ProductModel` | `src/infrastructure/product/repository/sequelize/product.model.ts` |
| Pattern to copy | `customer.route.ts`, `customer.presenter.ts`, `customer.e2e.spec.ts`, `express.ts` (all under `src/infrastructure/api/`) |

---

## TDD Cycle

Test runner: **Jest + Supertest**. `npm test` runs `tsc --noEmit` then `jest`.

### Step 1 — RED: write the E2E test first

Create `src/infrastructure/api/__tests__/product.e2e.spec.ts`, mirroring the Customer E2E test:

- `beforeEach` → `await sequelize.sync({ force: true })`; `afterAll` → `await sequelize.close()`.
- **"should create a product"** — `POST /product` with `{ name, price }` → expect `200`, `body.id` defined, `body.name`, `body.price`.
- **"should not create a product"** (mirrors Customer's negative case) — `POST /product` with an invalid payload (`price: -1`, which trips `Product.validate()`) → expect `500`.
- **"should list all products"** — `POST` two products, then:
  - `GET /product` (JSON) → expect `200`, `body.products.length === 2`, verify each `name`/`price`.
  - `GET /product` with `.set("Accept", "application/xml")` → expect `200`, and `text` contains `<?xml version="1.0" encoding="UTF-8"?>`, `<products>`, `<product>`, `<name>...</name>`, `<price>...</price>`, `</products>`.

Run `npm test` → **fails** (route/presenter absent, `/product` unregistered). This is the **Red** state.

```ts
import { app, sequelize } from "../express";
import request from "supertest";

describe("E2E test for product", () => {
  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it("should create a product", async () => {
    const response = await request(app)
      .post("/product")
      .send({ name: "Product A", price: 100 });

    expect(response.status).toBe(200);
    expect(response.body.id).toBeDefined();
    expect(response.body.name).toBe("Product A");
    expect(response.body.price).toBe(100);
  });

  it("should not create a product", async () => {
    const response = await request(app)
      .post("/product")
      .send({ name: "Product A", price: -1 });
    expect(response.status).toBe(500);
  });

  it("should list all products", async () => {
    await request(app).post("/product").send({ name: "Product A", price: 100 });
    await request(app).post("/product").send({ name: "Product B", price: 200 });

    const listResponse = await request(app).get("/product").send();
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.products.length).toBe(2);
    expect(listResponse.body.products[0].name).toBe("Product A");
    expect(listResponse.body.products[0].price).toBe(100);
    expect(listResponse.body.products[1].name).toBe("Product B");
    expect(listResponse.body.products[1].price).toBe(200);

    const listResponseXML = await request(app)
      .get("/product")
      .set("Accept", "application/xml")
      .send();

    expect(listResponseXML.status).toBe(200);
    expect(listResponseXML.text).toContain(`<?xml version="1.0" encoding="UTF-8"?>`);
    expect(listResponseXML.text).toContain(`<products>`);
    expect(listResponseXML.text).toContain(`<product>`);
    expect(listResponseXML.text).toContain(`<name>Product A</name>`);
    expect(listResponseXML.text).toContain(`<price>100</price>`);
    expect(listResponseXML.text).toContain(`</products>`);
  });
});
```

### Step 2 — GREEN: minimal implementation to pass

**1. `src/infrastructure/api/presenters/product.presenter.ts`** — clone `CustomerPresenter`, typed to `OutputListProductDto`:

```ts
import { toXML } from "jstoxml";
import { OutputListProductDto } from "../../../usecase/product/list/list.product.dto";

export default class ProductPresenter {
  static listXML(data: OutputListProductDto): string {
    const xmlOption = {
      header: true,
      indent: "  ",
      newline: "\n",
      allowEmpty: true,
    };

    return toXML(
      {
        products: {
          product: data.products.map((product) => ({
            id: product.id,
            name: product.name,
            price: product.price,
          })),
        },
      },
      xmlOption
    );
  }
}
```

**2. `src/infrastructure/api/routes/product.route.ts`** — clone `customer.route.ts`:

```ts
import express, { Request, Response } from "express";
import CreateProductUseCase from "../../../usecase/product/create/create.product.usecase";
import ListProductUseCase from "../../../usecase/product/list/list.product.usecase";
import ProductRepository from "../../product/repository/sequelize/product.repository";
import ProductPresenter from "../presenters/product.presenter";

export const productRoute = express.Router();

productRoute.post("/", async (req: Request, res: Response) => {
  const usecase = new CreateProductUseCase(new ProductRepository());
  try {
    const productDto = { name: req.body.name, price: req.body.price };
    const output = await usecase.execute(productDto);
    res.send(output);
  } catch (err) {
    res.status(500).send(err);
  }
});

productRoute.get("/", async (req: Request, res: Response) => {
  const usecase = new ListProductUseCase(new ProductRepository());
  const output = await usecase.execute({});

  res.format({
    json: async () => res.send(output),
    xml: async () => res.send(ProductPresenter.listXML(output)),
  });
});
```

**3. Update `src/infrastructure/api/express.ts`** — import `ProductModel` and `productRoute`; register the route and add the model:

```ts
import ProductModel from "../product/repository/sequelize/product.model";
import { productRoute } from "./routes/product.route";
// ...
app.use("/product", productRoute);
// ...
await sequelize.addModels([CustomerModel, ProductModel]);
```

Run `npm test` → all tests, including the new ones, **pass** (**Green**).

### Step 3 — REFACTOR
Confirm `tsc --noEmit` is clean, the existing Customer suite still passes, and the Product route/presenter match the Customer style (consistent imports, no dead code).

### Step 4 — README (PBI deliverable #2)
Update `README.md` with: how to install and run the API (`npm install`, `npm run dev`), the `GET /product` and `POST /product` routes (with JSON/XML examples), and how to run the E2E tests (`npm test`).

---

## Files to touch

| Action | File |
| --- | --- |
| Create (test first) | `src/infrastructure/api/__tests__/product.e2e.spec.ts` |
| Create | `src/infrastructure/api/presenters/product.presenter.ts` |
| Create | `src/infrastructure/api/routes/product.route.ts` |
| Modify | `src/infrastructure/api/express.ts` |
| Modify | `README.md` |

## Verification

- `npm test` — `tsc --noEmit` passes and Jest is green, including `product.e2e.spec.ts` (200 responses, JSON list of 2 products, and an XML body).
- Optional manual check: `npm run dev`, then
  - `curl localhost:3000/product` → JSON list
  - `curl -H "Accept: application/xml" localhost:3000/product` → XML list

## Acceptance criteria (from PBI 0002-1)
- [x] `GET /product` route calling `ListProductUseCase`.
- [x] Returns JSON list of products with status `200`.
- [x] E2E test simulating a real HTTP request, asserting status `200` and the expected body (JSON **and** XML).
- [x] README with run + E2E instructions.
