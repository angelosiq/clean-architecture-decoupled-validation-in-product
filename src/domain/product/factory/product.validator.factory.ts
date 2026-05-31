import ValidatorInterface from "../../@shared/validator/validator.interface";
import ProductYupValidator, {
  ValidatableProduct,
} from "../validator/product.yup.validator";

export default class ProductValidatorFactory {
  static create(): ValidatorInterface<ValidatableProduct> {
    return new ProductYupValidator();
  }
}
