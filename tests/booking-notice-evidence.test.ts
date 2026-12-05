import { describe, expect, it } from "vitest";
import { messageFor } from "../src/lib/messages";

describe("booking notice evidence boundary", () => {
  it("does not infer inbox delivery from a successful provider call or URL notice", () => {
    expect(messageFor("sent")).toBe("Check your booking status. Email delivery is not verified.");
  });
  it("does not infer zero deliveries or persistence from a failed batch or URL notice", () => {
    expect(messageFor("email-failed")).toBe("Check your booking status. Email delivery could not be verified.");
  });
  it("separates report notices from booking notices without asserting receipt", () => {
    expect(messageFor("report-sent")).toBe("Report submission status cannot be verified from this notice.");
    expect(messageFor("report-sent")).not.toContain("booking");
    expect(messageFor("report-sent")).not.toBe(messageFor("sent"));
  });
});
