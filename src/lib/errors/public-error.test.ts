import { describe, expect, it } from "vitest";
import { PublicError, toPublicErrorMessage, toSafeErrorLogCode } from "./public-error";

describe("public error boundaries", () => {
  it("returns explicitly approved public messages", () => {
    expect(toPublicErrorMessage(new PublicError("Try again."), "Fallback")).toBe("Try again.");
  });

  it("does not expose arbitrary internal errors", () => {
    expect(toPublicErrorMessage(new Error("database path leaked"), "Safe fallback")).toBe("Safe fallback");
  });

  it("classifies server errors without logging their messages", () => {
    expect(toSafeErrorLogCode(new Error("private customer or database detail"))).toBe("internal-error");
    expect(toSafeErrorLogCode(new PublicError("private public-error detail"))).toBe("public-error");
    expect(toSafeErrorLogCode({ reason: "private detail" })).toBe("unknown-error");
  });
});
