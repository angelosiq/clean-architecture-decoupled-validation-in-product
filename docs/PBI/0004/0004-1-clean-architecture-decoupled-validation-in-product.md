# Clean Architecture: Decoupled Validation in the Product Entity

## Objective

Now that we've learned how to create a decoupled validation process, your mission is to replicate that behavior for the `Product` entity. You must remove the direct validation rules from the entity and delegate them to a specialized validator class, minimizing coupling in your domain.

## Technologies & Tools

- **Language:** TypeScript
- **Pattern:** Validator Pattern / Validation Factory
- **Tests:** Unit Tests
- **Project Base:** Template Repository *(Required)*

## Base Structure (Required)

To complete this challenge, you **must** continue using the course codebase (or the evolution from the previous challenge).

- https://github.com/devfullcycle/fc-clean-architecture.git

## Technical Requirements

**Validator Creation**
Implement a validation class specific to the `Product` entity (`ProductYupValidator`), following the interface pattern defined in the module.

**Decoupling**
Refactor the `Product` entity so that it no longer validates data directly (with loose `if/else` blocks), but instead delegates to the validator you created.

- The entity must call the validator, which in turn must populate the `Notification` object (implemented in the previous challenge) whenever errors are found.

**Integrity**
The external behavior of the entity must not change. It should continue to reject invalid data, but internally the process must now be delegated.

## Test Criteria (Regression)

- **Tests Passing:** Since this is a refactoring task, it is critical to ensure all existing tests continue to pass.
- The goal is to change the *implementation* (the "how") without breaking the *behavior* (the "what").

## Deliverables

1. **Repository Link:** A link to your GitHub repository containing the implementation.
2. **README:** Instructions for running the tests.

## Delivery Rules

1. **Single Repository:** Only one project per repository is allowed.
2. **Main Branch:** All code must be on the `main` branch.
3. **Required Base:** Projects that do not follow the base structure will not be accepted.