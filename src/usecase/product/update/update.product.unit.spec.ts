import Product from "../../../domain/product/entity/product";
import UpdateProductUseCase from "./update.product.usecase";

const product = Product.createProduct("Product 1", 100);

const input = {
  id: product.id,
  name: "Product Updated",
  price: 150,
};

const MockRepository = () => {
  return {
    create: jest.fn(),
    findAll: jest.fn(),
    find: jest.fn().mockReturnValue(Promise.resolve(product)),
    update: jest.fn(),
  };
};

describe("Unit test for product update use case", () => {
  it("should update a product", async () => {
    const productRepository = MockRepository();
    const productUpdateUseCase = new UpdateProductUseCase(productRepository);
    const output = await productUpdateUseCase.execute(input);
    expect(output).toEqual({
      id: product.id,
      name: input.name,
      price: input.price,
    });
    expect(productRepository.update).toHaveBeenCalled();
  });
});
