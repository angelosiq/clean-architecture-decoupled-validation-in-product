# Clean Architecture: Product Listing API

## Objective

In this challenge, you must implement the **API (Web) layer** for the `Product` entity. Following the same approach demonstrated in class with the `Customer` entity, your goal is to create an endpoint that exposes the product listing use case, enabling access via HTTP requests.

---

## Technologies & Tools

- **Language:** TypeScript
- **Tests:** End-to-End (E2E)
- **Project Base:** Template Repository *(mandatory)*

---

## Base Structure (Mandatory)

To complete this challenge, you **must** use the base code provided by the course (or continue from previous challenges):

- [https://github.com/devfullcycle/fc-clean-architecture.git](https://github.com/devfullcycle/fc-clean-architecture.git)

---

## Technical Requirements

1. **Endpoint:** Create a route (e.g., `GET /product`) in the API.
2. **Integration:** This route must call the `ListProduct` Use Case (created in the previous challenge).
3. **Response:** The API must return a JSON containing the list of registered products and the appropriate status code (`200`).

---

## Test Requirements (Mandatory)

**End-to-End (E2E) Test:** An automated test verifying the full API flow is required.

- The test must simulate a real HTTP request to the created route.
- It must validate that the returned status code is `200`.
- It must validate that the response body contains the expected data (XML/JSON of products).

---

## Deliverables

1. **Repository Link:** A link to your GitHub repository containing the implementation.
2. **README:** Instructions on how to run the API and the E2E tests.

---

## Submission Rules

1. **Single Repository:** Only one project per repository is allowed.
2. **Main Branch:** All code must be on the `main` branch.
3. **Mandatory Base:** Projects that do not follow the base structure will not be accepted.
