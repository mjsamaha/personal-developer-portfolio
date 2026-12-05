import { describe, expect, it } from "vitest";
import { isValidSlug, slugify } from "../../../convex/lib/slugs";

describe("slugify", () => {
  it.each([
    ["Personal Developer Portfolio", "personal-developer-portfolio"],
    ["  Café Déjà-vu!  ", "cafe-deja-vu"],
    ["Matt's App", "matts-app"],
    ["C++ & Rust", "c-rust"],
    ["a---b___c", "a-b-c"],
  ])("turns %j into %j", (text, expected) => {
    expect(slugify(text)).toBe(expected);
  });

  it("returns an empty string when nothing can be transliterated", () => {
    expect(slugify("日本語")).toBe("");
    expect(slugify("  !!!  ")).toBe("");
  });

  it("never exceeds the limit or ends on a hyphen when it truncates", () => {
    const slug = slugify("ab ".repeat(60));
    expect(slug.length).toBeLessThanOrEqual(96);
    expect(slug.endsWith("-")).toBe(false);
    expect(isValidSlug(slug)).toBe(true);
    expect(slugify("x".repeat(200))).toHaveLength(96);
  });

  it("is idempotent and does not add a suffix", () => {
    const slug = slugify("My Project");
    expect(slugify(slug)).toBe(slug);
  });
});

describe("isValidSlug", () => {
  it.each(["a", "my-project", "v2-release", "123"])("accepts %j", (slug) => {
    expect(isValidSlug(slug)).toBe(true);
  });

  it.each(["", "-a", "a-", "a--b", "My-Project", "a_b", "a b", "café", "a".repeat(97)])(
    "rejects %j",
    (slug) => {
      expect(isValidSlug(slug)).toBe(false);
    },
  );

  it("accepts exactly the maximum length", () => {
    expect(isValidSlug("a".repeat(96))).toBe(true);
  });
});
