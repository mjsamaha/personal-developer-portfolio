import { describe, expect, it } from "vitest";
import {
  bioHasMoreThanExcerpt,
  buildBioExcerpt,
  buildHeroContent,
  HERO_EXCERPT_MAX_LENGTH,
  selectHeroInterests,
} from "../../../lib/portfolio/hero-content";

const words = (count: number) => Array.from({ length: count }, (_, i) => `word${i}`).join(" ");

describe("buildBioExcerpt", () => {
  it("returns nothing for an empty or whitespace-only bio", () => {
    expect(buildBioExcerpt("")).toBeUndefined();
    expect(buildBioExcerpt("  \n\n  ")).toBeUndefined();
  });

  it("returns a short single paragraph unchanged", () => {
    expect(buildBioExcerpt("I build reliable software.")).toBe("I build reliable software.");
  });

  it("joins wrapped lines and collapses whitespace", () => {
    expect(buildBioExcerpt("I build   reliable\nsoftware\r\nfor teams.")).toBe(
      "I build reliable software for teams.",
    );
  });

  it("uses the first usable prose, skipping headings and image-only blocks", () => {
    const bio =
      "# About me\n\n![Portrait](https://example.com/me.png)\n\nI build reliable software.";
    expect(buildBioExcerpt(bio)).toBe("I build reliable software.");
  });

  it("shows link labels and drops their URLs and formatting marks", () => {
    expect(buildBioExcerpt("I write [Go](https://go.dev) and **Rust** with `cargo`.")).toBe(
      "I write Go and Rust with cargo.",
    );
  });

  it("keeps underscores inside identifiers", () => {
    expect(buildBioExcerpt("I like snake_case_names and _emphasis_.")).toBe(
      "I like snake_case_names and emphasis.",
    );
  });

  it("omits the excerpt when there is no prose", () => {
    expect(buildBioExcerpt("![Only an image](https://example.com/me.png)")).toBeUndefined();
    expect(buildBioExcerpt("# Heading only")).toBeUndefined();
    expect(buildBioExcerpt("Heading\n=======")).toBeUndefined();
    expect(buildBioExcerpt("```ts\nconst x = 1;\n```")).toBeUndefined();
    expect(buildBioExcerpt("- one\n- two")).toBeUndefined();
    expect(buildBioExcerpt("> quoted only")).toBeUndefined();
  });

  it("stops a paragraph at a list that interrupts it", () => {
    expect(buildBioExcerpt("I work on:\n- compilers\n- networks")).toBe("I work on:");
  });

  it("keeps text that is exactly at the limit", () => {
    const text = `${"a".repeat(70)} ${"b".repeat(69)}`;
    expect(text).toHaveLength(HERO_EXCERPT_MAX_LENGTH);
    expect(buildBioExcerpt(text)).toBe(text);
  });

  it("cuts longer prose at a word boundary within the limit, including the ellipsis", () => {
    const text = words(60);
    const excerpt = buildBioExcerpt(text);

    expect(excerpt).toBeDefined();
    expect(excerpt!.length).toBeLessThanOrEqual(HERO_EXCERPT_MAX_LENGTH);
    expect(excerpt!.endsWith("…")).toBe(true);

    const head = excerpt!.slice(0, -1);
    expect(text.startsWith(head)).toBe(true);
    expect(text[head.length]).toBe(" ");
  });

  it("hard-cuts a long unbroken word at the limit", () => {
    const excerpt = buildBioExcerpt("a".repeat(300));

    expect(Array.from(excerpt!)).toHaveLength(HERO_EXCERPT_MAX_LENGTH);
    expect(excerpt!.endsWith("…")).toBe(true);
  });

  it("does not split a character made of two UTF-16 units", () => {
    const excerpt = buildBioExcerpt("a😀".repeat(100));
    const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

    expect(Array.from(excerpt!)).toHaveLength(HERO_EXCERPT_MAX_LENGTH);
    expect(excerpt!.endsWith("…")).toBe(true);
    expect(loneSurrogate.test(excerpt!)).toBe(false);
  });

  it("treats a paragraph with no letters or numbers as having no prose", () => {
    expect(buildBioExcerpt("😀😀")).toBeUndefined();
  });
});

describe("selectHeroInterests", () => {
  const skill = (name: string) => ({ name });

  it("takes the first three names in query order", () => {
    const skills = ["Zig", "Go", "Rust", "C"].map(skill);
    expect(selectHeroInterests(skills)).toEqual(["Zig", "Go", "Rust"]);
  });

  it("returns what is available when there are fewer than three", () => {
    expect(selectHeroInterests([skill("Go")])).toEqual(["Go"]);
    expect(selectHeroInterests([])).toEqual([]);
  });

  it("de-duplicates by trimmed, case-insensitive name and keeps the first casing", () => {
    const skills = ["TypeScript", " typescript ", "TYPESCRIPT", "Go"].map(skill);
    expect(selectHeroInterests(skills)).toEqual(["TypeScript", "Go"]);
  });

  it("does not let duplicates use up the limit", () => {
    const skills = ["A", "a", "B", "b", "C", "D"].map(skill);
    expect(selectHeroInterests(skills)).toEqual(["A", "B", "C"]);
  });

  it("ignores blank names and trims the rest", () => {
    expect(selectHeroInterests(["  ", " Linux ", ""].map(skill))).toEqual(["Linux"]);
  });
});

describe("bioHasMoreThanExcerpt", () => {
  it("is false when the excerpt is the whole plain bio", () => {
    const bio = "I build   reliable\nsoftware.";
    expect(bioHasMoreThanExcerpt(bio, buildBioExcerpt(bio))).toBe(false);
  });

  it("is true when the excerpt was cut", () => {
    const bio = words(60);
    expect(bioHasMoreThanExcerpt(bio, buildBioExcerpt(bio))).toBe(true);
  });

  it("is true when Markdown or further paragraphs would be lost", () => {
    const formatted = "I build **reliable** software.";
    expect(bioHasMoreThanExcerpt(formatted, buildBioExcerpt(formatted))).toBe(true);

    const longer = "First paragraph.\n\nSecond paragraph.";
    expect(bioHasMoreThanExcerpt(longer, buildBioExcerpt(longer))).toBe(true);
  });

  it("is true when there is no excerpt at all", () => {
    expect(bioHasMoreThanExcerpt("- one\n- two", undefined)).toBe(true);
  });
});

describe("buildHeroContent", () => {
  it("combines the excerpt, interests and full-bio decision", () => {
    const content = buildHeroContent({
      bio: "I build reliable software.",
      skills: [{ name: "Go" }, { name: "go" }, { name: "Rust" }],
    });

    expect(content).toEqual({
      excerpt: "I build reliable software.",
      interests: ["Go", "Rust"],
      showFullBio: false,
    });
  });

  it("omits optional pieces without inventing replacements", () => {
    expect(buildHeroContent({ bio: "# Notes", skills: [] })).toEqual({
      excerpt: undefined,
      interests: [],
      showFullBio: true,
    });
  });
});
