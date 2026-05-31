# Clean Architecture: Notification Pattern in the Product Entity

## Objective

In this challenge, you must refactor the `Product` entity's validation to use the **Notification Pattern**. The goal is to replace the immediate throwing of exceptions (which interrupt the flow) with an **error-accumulating container**, allowing the application to identify and report all inconsistencies at once.

---

## Technologies & Tools

- **Language:** TypeScript
- **Pattern:** Notification Pattern
- **Tests:** Unit tests (Jest or similar)
- **Project Base:** Template Repository *(required)*

---

## Base Structure (Required)

You must use the base code provided by the course to complete this challenge.

- [https://github.com/devfullcycle/fc-clean-architecture.git](https://github.com/devfullcycle/fc-clean-architecture.git)

---

## Technical Requirements

### Refactoring

Modify the `Product` class (and its validations) to use the Notification Pattern:

- Instead of immediately throwing an `Error` when a rule is broken, the entity must **add the error to the notification**.
- The entity should only be considered invalid if there are errors in the notification.

### Validation

Ensure that all current business rules of the entity continue to be enforced.

---

## Test Criteria (Required)

You must create or adapt the automated tests to validate the new behavior.

- **Multiple Errors Test:** You are required to create a specific test that forces two simultaneous validation errors (e.g., empty `Name` and negative `Price`) and verifies that the notification contains **both** errors.

---

## Deliverables

1. **Repository Link:** A link to your GitHub repository containing the refactored code and tests.
2. **README:** Instructions on how to run the tests.

---

## Delivery Rules

1. **Single Repository:** Only one project per repository is accepted.
2. **Main Branch:** All code must be on the `main` branch.
3. **Required Base:** Projects that do not use the provided base repository structure will not be accepted.