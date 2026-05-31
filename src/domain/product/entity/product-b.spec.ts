import NotificationError from "../../@shared/notification/notification.error";
import ProductB from "./product-b";

const validUuid = "550e8400-e29b-41d4-a716-446655440000";

describe("ProductB unit tests", () => {
  it("should throw error when id is empty", () => {
    expect(() => {
      new ProductB("", "Product 1", 100);
    }).toThrowError("Invalid uuid");
  });

  it("should throw error when name is empty", () => {
    expect(() => {
      new ProductB(validUuid, "", 100);
    }).toThrowError("Name is required");
  });

  it("should throw error when price is less than zero", () => {
    expect(() => {
      new ProductB(validUuid, "Name", -1);
    }).toThrowError("Price must be greater than zero");
  });

  it("should change name", () => {
    const product = new ProductB(validUuid, "Product 1", 100);
    product.changeName("Product 2");
    expect(product.name).toBe("Product 2");
  });

  it("should return the doubled price", () => {
    const product = new ProductB(validUuid, "Product 1", 100);
    expect(product.price).toBe(200);
  });

  it("should create product with generated id", () => {
    const product = ProductB.createProductB("Product 1", 100);
    expect(product.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(product.name).toBe("Product 1");
    expect(product.price).toBe(200);
  });

  it("should reject invalid uuid via constructor", () => {
    expect(() => new ProductB("123", "Product 1", 100)).toThrowError(
      "Invalid uuid"
    );
  });

  it("should accumulate name and price errors", () => {
    expect.assertions(3);
    try {
      new ProductB(validUuid, "", -1);
    } catch (e) {
      const err = e as NotificationError;
      expect(err.errors.length).toBe(2);
      expect(err.errors).toContainEqual({
        context: "product",
        message: "Name is required",
      });
      expect(err.errors).toContainEqual({
        context: "product",
        message: "Price must be greater than zero",
      });
    }
  });

  it("should accumulate id, name and price errors together", () => {
    try {
      new ProductB("invalid", "", -1);
    } catch (e) {
      const err = e as NotificationError;
      expect(err.errors).toContainEqual({
        context: "uuid",
        message: "Invalid uuid",
      });
      expect(err.errors).toContainEqual({
        context: "product",
        message: "Name is required",
      });
      expect(err.errors).toContainEqual({
        context: "product",
        message: "Price must be greater than zero",
      });
    }
  });
});
