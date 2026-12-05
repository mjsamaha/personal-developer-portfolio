import { ConvexError } from "convex/values";
import { describe, expect, it } from "vitest";
import {
  assertImageCapacity,
  validateCaption,
  validateProjectFields,
  validateSlug,
  validateTaxonomyName,
  type ProjectFields,
} from "../../../convex/lib/validators";

const valid: ProjectFields = {
  title: "Portfolio",
  slug: "portfolio",
  summary: "A personal site.",
  description: "Longer text.",
  features: ["One", "Two"],
};

// ConvexError carries the offending field so forms can show a message next to it.
function failingField(run: () => void): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof ConvexError) {
      return (error.data as { field: string }).field;
    }
    throw error;
  }
  return undefined;
}

describe("validateProjectFields", () => {
  it("accepts required fields only and every optional field at its limit", () => {
    expect(failingField(() => validateProjectFields(valid))).toBeUndefined();
    expect(
      failingField(() =>
        validateProjectFields({
          title: "t".repeat(160),
          slug: "s".repeat(96),
          summary: "s".repeat(300),
          description: "d".repeat(20_000),
          objectives: "o".repeat(5_000),
          features: Array.from({ length: 20 }, () => "f".repeat(200)),
          architecture: "a".repeat(10_000),
          releaseInfo: "r".repeat(300),
          repoUrl: `https://example.com/${"p".repeat(500 - "https://example.com/".length)}`,
        }),
      ),
    ).toBeUndefined();
  });

  it.each<[name: string, override: Partial<ProjectFields>, field: string]>([
    ["an empty title", { title: "" }, "title"],
    ["a long title", { title: "t".repeat(161) }, "title"],
    ["an invalid slug", { slug: "Not A Slug" }, "slug"],
    ["an empty summary", { summary: "" }, "summary"],
    ["a long summary", { summary: "s".repeat(301) }, "summary"],
    ["an empty description", { description: "" }, "description"],
    ["a long description", { description: "d".repeat(20_001) }, "description"],
    ["long objectives", { objectives: "o".repeat(5_001) }, "objectives"],
    ["long architecture", { architecture: "a".repeat(10_001) }, "architecture"],
    ["long release info", { releaseInfo: "r".repeat(301) }, "releaseInfo"],
    ["21 features", { features: Array.from({ length: 21 }, () => "f") }, "features"],
    ["an empty feature", { features: ["ok", ""] }, "features[1]"],
    ["a long feature", { features: ["f".repeat(201)] }, "features[0]"],
    ["an http repository link", { repoUrl: "http://example.com" }, "repoUrl"],
    ["a malformed live link", { liveUrl: "not a url" }, "liveUrl"],
    [
      "a script documentation link",
      { documentationUrl: "javascript:alert(1)" },
      "documentationUrl",
    ],
    [
      "a link over 500 characters",
      { repoUrl: `https://example.com/${"p".repeat(500)}` },
      "repoUrl",
    ],
  ])("rejects %s and names the field", (_name, override, field) => {
    expect(failingField(() => validateProjectFields({ ...valid, ...override }))).toBe(field);
  });
});

describe("validateSlug", () => {
  it("names the slug field for empty and malformed values", () => {
    expect(failingField(() => validateSlug("slug", ""))).toBe("slug");
    expect(failingField(() => validateSlug("slug", "a--b"))).toBe("slug");
    expect(failingField(() => validateSlug("slug", "a".repeat(97)))).toBe("slug");
    expect(failingField(() => validateSlug("slug", "good-slug"))).toBeUndefined();
  });
});

describe("caption, taxonomy name, and image capacity", () => {
  it("limits captions to 200 characters and allows none", () => {
    expect(failingField(() => validateCaption(undefined))).toBeUndefined();
    expect(failingField(() => validateCaption("c".repeat(200)))).toBeUndefined();
    expect(failingField(() => validateCaption("c".repeat(201)))).toBe("caption");
  });

  it("requires a taxonomy name of 1 to 60 characters", () => {
    expect(failingField(() => validateTaxonomyName(""))).toBe("name");
    expect(failingField(() => validateTaxonomyName("n".repeat(60)))).toBeUndefined();
    expect(failingField(() => validateTaxonomyName("n".repeat(61)))).toBe("name");
  });

  it("allows up to 20 attached images and rejects the 21st", () => {
    expect(failingField(() => assertImageCapacity(19))).toBeUndefined();
    expect(failingField(() => assertImageCapacity(20))).toBe("images");
  });
});
