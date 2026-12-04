import { describe, expect, it } from "vitest";
import { safeNextPath, validateCountry, validateEmail, validatePassword, validateUsername } from "@/lib/auth/validation";
import { can, topRole } from "@/lib/auth/roles";
import { countryName, countryOptions } from "@/lib/countries";

describe("account validation", () => {
  it("accepts simple usernames and rejects the rest", () => {
    expect(validateUsername("Urek_42")).toBeNull();
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("a".repeat(21))).not.toBeNull();
    expect(validateUsername("Élodie")).not.toBeNull();
    expect(validateUsername("my name")).not.toBeNull();
    expect(validateUsername("Admin")).toBe("Ce pseudo est réservé.");
  });

  it("checks e-mails, passwords and countries", () => {
    expect(validateEmail("a@b.co")).toBeNull();
    expect(validateEmail("a@b")).not.toBeNull();
    expect(validatePassword("abcdefg1")).toBeNull();
    expect(validatePassword("abcdefgh")).not.toBeNull();
    expect(validatePassword("short1")).not.toBeNull();
    expect(validateCountry("MA")).toBeNull();
    expect(validateCountry("XX")).not.toBeNull();
    expect(validateCountry("ma")).not.toBeNull();
  });

  it("only allows same-site redirects", () => {
    expect(safeNextPath("/profile")).toBe("/profile");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath(null, "/x")).toBe("/x");
  });

  it("names countries in French", () => {
    expect(countryName("MA")).toBe("Maroc");
    expect(countryOptions().length).toBe(249);
  });
});

describe("roles", () => {
  it("grants permissions by role", () => {
    expect(can(["player"], "manage_content")).toBe(false);
    expect(can(["player", "content_manager"], "manage_content")).toBe(true);
    expect(can(["admin"], "manage_roles")).toBe(false);
    expect(can(["super_admin"], "manage_roles")).toBe(true);
    expect(topRole(["player", "moderator"])).toBe("moderator");
  });
});
