import { describe, expect, it } from "vitest";
import { buildProjectSitemap } from "../../../lib/projects/sitemap";
import { siteOrigin } from "../../../lib/site-url";

describe("buildProjectSitemap", () => {
  it("lists the projects page even when nothing is published", () => {
    expect(buildProjectSitemap("https://example.com", [])).toEqual([
      { url: "https://example.com/projects" },
    ]);
  });

  it("adds one detail URL per published slug with its last change", () => {
    const entries = buildProjectSitemap("https://example.com", [
      { slug: "first", updatedAt: 1_700_000_000_000 },
      { slug: "second", updatedAt: 1_800_000_000_000 },
    ]);

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://example.com/projects",
      "https://example.com/projects/first",
      "https://example.com/projects/second",
    ]);
    expect(entries[1].lastModified).toEqual(new Date(1_700_000_000_000));
  });

  it("never includes admin or media addresses", () => {
    const urls = buildProjectSitemap("https://example.com", [{ slug: "a", updatedAt: 1 }]).map(
      (entry) => entry.url,
    );
    expect(urls.some((url) => url.includes("/admin") || url.includes("/media"))).toBe(false);
  });

  it("keeps an unexpected slug from breaking out of the path", () => {
    const [, entry] = buildProjectSitemap("https://example.com", [
      { slug: "a/../b?x=1", updatedAt: 1 },
    ]);
    expect(entry.url).toBe("https://example.com/projects/a%2F..%2Fb%3Fx%3D1");
  });
});

describe("siteOrigin", () => {
  it("prefers an explicit SITE_URL and drops any path or trailing slash", () => {
    expect(
      siteOrigin({
        SITE_URL: "https://matthewsamaha.dev/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.app",
      }),
    ).toBe("https://matthewsamaha.dev");
    expect(siteOrigin({ SITE_URL: "https://example.com/some/path" })).toBe("https://example.com");
  });

  it("uses the Vercel production host when SITE_URL is unset", () => {
    expect(siteOrigin({ VERCEL_PROJECT_PRODUCTION_URL: "portfolio.vercel.app" })).toBe(
      "https://portfolio.vercel.app",
    );
  });

  it("falls back to local development", () => {
    expect(siteOrigin({})).toBe("http://localhost:3000");
    expect(siteOrigin({ SITE_URL: "  ", VERCEL_PROJECT_PRODUCTION_URL: "" })).toBe(
      "http://localhost:3000",
    );
  });

  it("skips an unusable value instead of emitting a malformed URL", () => {
    expect(
      siteOrigin({ SITE_URL: "not a url", VERCEL_PROJECT_PRODUCTION_URL: "portfolio.vercel.app" }),
    ).toBe("https://portfolio.vercel.app");
    expect(siteOrigin({ SITE_URL: "javascript:alert(1)" })).toBe("http://localhost:3000");
  });
});
