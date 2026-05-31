import crypto from "crypto";
import ValueObject from "./value-object.abstract";

export default class UUID extends ValueObject {
  private value: string;

  constructor(uuid: string) {
    super();
    this.value = uuid;
    this.validate();
  }

  static create() {
    return new UUID(crypto.randomUUID());
  }

  validate(): void {
    if (
      !this.value ||
      !this.value.match(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      )
    ) {
      this.notification.addError({ context: "uuid", message: "Invalid uuid" });
    }
  }

  getValue() {
    return this.value;
  }
}
