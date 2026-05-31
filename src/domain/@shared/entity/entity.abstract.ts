import Notification from "../notification/notification";
import UUID from "../value-object/uuid";

export default abstract class Entity {
  protected _id!: UUID;
  public notification: Notification;

  constructor() {
    this.notification = new Notification();
  }

  protected setId(id: string): void {
    this._id = new UUID(id);
    this._id.notification
      .getErrors()
      .forEach((e) => this.notification.addError(e));
  }

  get id(): string {
    return this._id.getValue();
  }
}
