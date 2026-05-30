# Clean Architecture: Use Cases for the Product Entity

## Objective

Following the pattern presented in the lessons on the **Customer** entity, your mission now is to replicate the architecture for the **Product** entity. You must implement the use cases for the basic operations (CRUD) and ensure reliability through a complete testing strategy.

## Technologies and Patterns

- **Language:** TypeScript
- **Architecture:** Clean Architecture (Use Cases)
- **Testing:** Unit and Integration
- **Project Base:** Template Repository (Mandatory)

## Base Structure (Mandatory)

To complete this challenge, you are **required** to use the base code provided by the course:

https://github.com/devfullcycle/fc-clean-architecture.git

## Technical Requirements

You must create the 4 Use Cases below for the **Product** entity:

- **Create:** Create a product.
- **Find:** Find a product by ID.
- **List:** List all products.
- **Update:** Update a product's data.

> **Tip:** Use DTOs (Input/Output) to isolate your Use Cases.

## Testing Requirements (Highest Priority)

For this challenge to be accepted, **test coverage must be complete**. For **EACH** of the 4 Use Cases above, you are required to implement:

- **Unit Tests:** Validating the isolated business logic (with mocks).
- **Integration Tests:** Validating the complete flow with the database.

> **Example:** The `UpdateProduct` Use Case must have its unit test file **AND** its integration test file.

## Deliverable

- **Repository Link:** The link to your GitHub repository containing the implementation.
- **README:** Instructions on how to run the tests.

## Submission Rules

- **Single Repository:** You must submit only one project per repository.
- **Main Branch:** All code must be on the `main` branch.
- **Mandatory Base:** Projects that do not follow the base structure will not be accepted.
