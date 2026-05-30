import UUID from "../../@shared/value-object/uuid";
import ProductInterface from "./product.interface";

export default class ProductB implements ProductInterface {
  private _id: UUID;
  private _name: string;
  private _price: number;

  constructor(id: string, name: string, price: number) {
    this._id = new UUID(id);
    this._name = name;
    this._price = price;
    this.validate();
  }

  static createProductB(name: string, price: number): ProductB {
    return new ProductB(UUID.create().getValue(), name, price);
  }

  get id(): string {
    return this._id.getValue();
  }

  get name(): string {
    return this._name;
  }

  get price(): number {
    return this._price * 2;
  }

  changeName(name: string): void {
    this._name = name;
    this.validate();
  }

  changePrice(price: number): void {
    this._price = price;
    this.validate();
  }

  validate(): boolean {
    if (this._name.length === 0) {
      throw new Error("Name is required");
    }
    if (this._price < 0) {
      throw new Error("Price must be greater than zero");
    }
    return true;
  }
}
