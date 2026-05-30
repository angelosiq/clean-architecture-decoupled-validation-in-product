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
