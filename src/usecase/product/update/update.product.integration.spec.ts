import { Sequelize } from "sequelize-typescript";
import Product from "../../../domain/product/entity/product";
import ProductModel from "../../../infrastructure/product/repository/sequelize/product.model";
import ProductRepository from "../../../infrastructure/product/repository/sequelize/product.repository";
import UpdateProductUseCase from "./update.product.usecase";

describe("Integration test update product use case", () => {
  let sequelize: Sequelize;

  beforeEach(async () => {
    sequelize = new Sequelize({
      dialect: "sqlite",
      storage: ":memory:",
      logging: false,
      sync: { force: true },
    });
    await sequelize.addModels([ProductModel]);
    await sequelize.sync();
  });

  afterEach(async () => {
    await sequelize.close();
  });

  it("should update a product", async () => {
    const productRepository = new ProductRepository();
    const usecase = new UpdateProductUseCase(productRepository);
    const product = Product.createProduct("Product 1", 100);
    await productRepository.create(product);
    const input = {
      id: product.id,
      name: "Product Updated",
      price: 150,
    };
    const output = await usecase.execute(input);
    expect(output).toEqual(input);
    const productModel = await ProductModel.findOne({
      where: { id: product.id },
    });
    expect(productModel.toJSON()).toStrictEqual({
      id: product.id,
      name: "Product Updated",
      price: 150,
    });
  });
});
