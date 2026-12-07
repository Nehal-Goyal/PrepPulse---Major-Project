import { describe, expect, it } from "vitest";
import { validatePassword } from "@/lib/auth/password";

describe("validatePassword", () => {
  it("accepts a strong valid password", () => {
    const res = validatePassword("V!oletPulse#2026", {
      email: "nehal@jecrc.edu",
      name: "Nehal Goyal",
    });
    expect(res.isValid).toBe(true);
    expect(res.strength).toBe("Strong");
    expect(res.errors).toHaveLength(0);
  });

  it("enforces minimum 8 and maximum 64 characters", () => {
    const short = validatePassword("Ab1!xyz");
    expect(short.rules.minLength).toBe(false);
    expect(short.isValid).toBe(false);

    const long = validatePassword("A1!a".repeat(17)); // 68 chars
    expect(long.rules.maxLength).toBe(false);
    expect(long.isValid).toBe(false);
  });

  it("requires uppercase, lowercase, number, and special character", () => {
    expect(validatePassword("alllower1!").rules.uppercase).toBe(false);
    expect(validatePassword("ALLUPPER1!").rules.lowercase).toBe(false);
    expect(validatePassword("NoNumberHere!").rules.number).toBe(false);
    expect(validatePassword("NoSpecial123").rules.special).toBe(false);
  });

  it("rejects spaces", () => {
    const res = validatePassword("Good Pass1!");
    expect(res.rules.noSpaces).toBe(false);
    expect(res.isValid).toBe(false);
  });

  it("rejects passwords containing the email local part or first name (case-insensitive)", () => {
    const withName = validatePassword("Nehal@2026!", {
      email: "student@jecrc.edu",
      name: "Nehal Goyal",
    });
    expect(withName.rules.noPersonalInfo).toBe(false);
    expect(withName.isValid).toBe(false);

    const withEmail = validatePassword("MyJecrc99!Pass", {
      email: "jecrc99@example.com",
      name: "Suhani Garg",
    });
    expect(withEmail.rules.noPersonalInfo).toBe(false);
    expect(withEmail.isValid).toBe(false);
  });

  it("rejects common passwords", () => {
    const res = validatePassword("password123");
    expect(res.rules.notCommon).toBe(false);
    expect(res.isValid).toBe(false);
  });

  it("computes Weak, Fair, Good, and Strong strength levels", () => {
    expect(validatePassword("abc").strength).toBe("Weak");
    expect(validatePassword("abcdefgh").strength).toBe("Fair");
    expect(validatePassword("Abcdef1!").strength).toBe("Good"); // 8 chars, all rules met
    expect(validatePassword("Abcdef1!Wxyz").strength).toBe("Strong"); // 12+ chars, all rules met
  });
});
