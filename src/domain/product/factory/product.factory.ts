import Product from "../entity/product";
import ProductInterface from "../entity/product.interface";
import ProductB from "../entity/product-b";

export default class ProductFactory {
  public static create(
    type: string,
    name: string,
    price: number
  ): ProductInterface {
    switch (type) {
      case "a":
        return Product.createProduct(name, price);
      case "b":
        return ProductB.createProductB(name, price);
      default:
        throw new Error("Product type not supported");
    }
  }
}
