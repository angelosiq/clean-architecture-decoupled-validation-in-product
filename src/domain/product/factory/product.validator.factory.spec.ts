import ProductValidatorFactory from "./product.validator.factory";
import ProductYupValidator from "../validator/product.yup.validator";

it("should create a ProductYupValidator", () => {
  expect(ProductValidatorFactory.create()).toBeInstanceOf(ProductYupValidator);
});
