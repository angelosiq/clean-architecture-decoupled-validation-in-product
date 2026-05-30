import UUID from "./uuid";

describe("UUID value object unit tests", () => {
  it("should create a valid uuid", () => {
    const uuid = UUID.create();
    expect(uuid.getValue()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });

  it("should throw when uuid is invalid", () => {
    expect(() => new UUID("not-a-uuid")).toThrow("Invalid uuid");
  });

  it("should throw when uuid is empty", () => {
    expect(() => new UUID("")).toThrow("Invalid uuid");
  });
});
