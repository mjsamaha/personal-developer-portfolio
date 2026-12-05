// The public origin used where an absolute URL is required (the sitemap and robots file).
// SITE_URL wins; on Vercel the production domain is supplied automatically; otherwise local dev.
// An unusable value is skipped rather than producing a malformed URL.
const LOCAL_ORIGIN = "http://localhost:3000";

type SiteEnv = Record<string, string | undefined>;

function originOf(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function siteOrigin(env: SiteEnv = process.env): string {
  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return (
    originOf(env.SITE_URL) ??
    (vercelHost ? originOf(`https://${vercelHost}`) : null) ??
    LOCAL_ORIGIN
  );
}
