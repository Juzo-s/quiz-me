import { describe, expect, it } from "vitest";
import { safeNextPath, validateCountry, validateEmail, validatePassword, validateUsername } from "@/lib/auth/validation";
import { can, topRole } from "@/lib/auth/roles";
import { isOAuthProvider, oauthErrorKind, parseEnabledProviders, suggestUsername } from "@/lib/auth/providers";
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

describe("social sign-in", () => {
  it("only enables known providers, in a fixed order", () => {
    expect(parseEnabledProviders(undefined)).toEqual([]);
    expect(parseEnabledProviders("x, Google ,facebook").map((p) => p.id)).toEqual(["google", "x"]);
    expect(parseEnabledProviders("twitter,discord").map((p) => p.id)).toEqual(["discord", "x"]);
    expect(isOAuthProvider("google")).toBe(true);
    expect(isOAuthProvider("github")).toBe(false);
    expect(oauthErrorKind("access_denied")).toBe("cancelled");
    expect(oauthErrorKind("server_error")).toBe("oauth");
  });

  it("suggests a valid pseudo from the provider's profile", () => {
    expect(suggestUsername({ user_name: "urek_dev", name: "Urek" })).toBe("urek_dev");
    expect(suggestUsername({ custom_claims: { global_name: "Élodie Ray" }, name: "elo#1234" })).toBe("Elodie_Ray");
    expect(suggestUsername({ full_name: "Jean-Michel Dupont" })).toBe("Jean_Michel_Dupont");
    expect(suggestUsername({ name: "a" })).toBeNull();
    expect(suggestUsername({ name: "admin" })).toBeNull();
    expect(suggestUsername({ name: "李" , full_name: "Li Wei" })).toBe("Li_Wei");
    expect(suggestUsername({ name: "averyveryverylongdisplayname" })?.length).toBeLessThanOrEqual(20);
    expect(suggestUsername(null)).toBeNull();
  });
});
