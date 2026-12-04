import { describe, expect, it } from "vitest";
import { hasPublishedContent } from "../../../lib/portfolio/has-published-content";

const empty = { profile: null, experiences: [], education: [], skills: [], certifications: [] };

describe("hasPublishedContent", () => {
  it("is false when nothing is published", () => {
    expect(hasPublishedContent(empty)).toBe(false);
  });

  it("is true for a published profile alone", () => {
    expect(hasPublishedContent({ ...empty, profile: { displayName: "Ada" } })).toBe(true);
  });

  it("is true when the profile is unpublished but a background entry is published", () => {
    expect(hasPublishedContent({ ...empty, experiences: [{}] })).toBe(true);
    expect(hasPublishedContent({ ...empty, education: [{}] })).toBe(true);
    expect(hasPublishedContent({ ...empty, skills: [{}] })).toBe(true);
    expect(hasPublishedContent({ ...empty, certifications: [{}] })).toBe(true);
  });
});
