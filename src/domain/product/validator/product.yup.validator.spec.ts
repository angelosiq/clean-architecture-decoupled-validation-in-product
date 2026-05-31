import Notification from "../../@shared/notification/notification";
import ProductYupValidator from "./product.yup.validator";

const validUuid = "550e8400-e29b-41d4-a716-446655440000";
const stub = (name: string, price: number) => ({
  id: validUuid,
  name,
  price,
  notification: new Notification(),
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
      context: "product",
      message: "Name is required",
    });
  });

  it("should add 'Price must be greater than zero' when price is negative", () => {
    const p = stub("Product 1", -1);
    new ProductYupValidator().validate(p);
    expect(p.notification.getErrors()).toContainEqual({
      context: "product",
      message: "Price must be greater than zero",
    });
  });

  it("should accumulate name and price errors at once", () => {
    const p = stub("", -1);
    new ProductYupValidator().validate(p);
    expect(p.notification.getErrors().length).toBe(2);
  });
});
