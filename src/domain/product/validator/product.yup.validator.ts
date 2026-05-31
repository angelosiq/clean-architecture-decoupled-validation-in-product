import * as yup from "yup";
import ValidatorInterface from "../../@shared/validator/validator.interface";
import Notification from "../../@shared/notification/notification";
import ProductInterface from "../entity/product.interface";

export type ValidatableProduct = ProductInterface & { notification: Notification };

export default class ProductYupValidator
  implements ValidatorInterface<ValidatableProduct>
{
  validate(entity: ValidatableProduct): void {
    try {
      yup
        .object()
        .shape({
          name: yup.string().required("Name is required"),
          price: yup.number().min(0, "Price must be greater than zero"),
        })
        .validateSync(
          { name: entity.name, price: entity.price },
          { abortEarly: false }
        );
    } catch (errors) {
      const e = errors as yup.ValidationError;
      e.errors.forEach((error) => {
        entity.notification.addError({ context: "product", message: error });
      });
    }
  }
}
