import UUID from "./uuid";

describe("UUID value object unit tests", () => {
  it("should create a valid uuid", () => {
    const uuid = UUID.create();
    expect(uuid.getValue()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(uuid.notification.hasErrors()).toBe(false);
  });

  it("should accumulate error when uuid is invalid", () => {
    const uuid = new UUID("not-a-uuid");
    expect(uuid.notification.hasErrors()).toBe(true);
    expect(uuid.notification.getErrors()).toContainEqual({
      context: "uuid",
      message: "Invalid uuid",
    });
  });

  it("should accumulate error when uuid is empty", () => {
    expect(new UUID("").notification.hasErrors()).toBe(true);
  });
});
