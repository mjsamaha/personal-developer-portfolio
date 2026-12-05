import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { isValidSlug } from "./slugs";

export const status = v.union(
  v.literal("draft"),
  v.literal("review"),
  v.literal("published"),
  v.literal("archived"),
);

// Descriptive only and independent of the publishing status above.
export const projectStage = v.union(
  v.literal("planned"),
  v.literal("in-progress"),
  v.literal("released"),
  v.literal("archived"),
);

export const projectImageKind = v.union(v.literal("screenshot"), v.literal("diagram"));

export const linkKind = v.union(
  v.literal("github"),
  v.literal("linkedin"),
  v.literal("website"),
  v.literal("other"),
);

export const profileLink = v.object({
  label: v.string(),
  url: v.string(),
  kind: linkKind,
});

type LengthLimits = {
  min?: number;
  max?: number;
};

const CALENDAR_DATE_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/;

export const fieldLimits = {
  profile: {
    displayName: { min: 1, max: 100 },
    headline: { min: 1, max: 160 },
    bio: { min: 1, max: 10_000 },
    location: { max: 100 },
    linkLabel: { min: 1, max: 60 },
  },
  experiences: {
    company: { min: 1, max: 160 },
    title: { min: 1, max: 160 },
    location: { max: 100 },
    summary: { min: 1, max: 5_000 },
  },
  education: {
    institution: { min: 1, max: 160 },
    credential: { min: 1, max: 160 },
    field: { max: 160 },
    summary: { max: 5_000 },
  },
  certifications: {
    name: { min: 1, max: 160 },
    issuer: { min: 1, max: 160 },
  },
  skills: {
    name: { min: 1, max: 100 },
    group: { min: 1, max: 100 },
  },
  slug: { min: 1, max: 96 },
  projects: {
    title: { min: 1, max: 160 },
    summary: { min: 1, max: 300 },
    description: { min: 1, max: 20_000 },
    objectives: { max: 5_000 },
    feature: { min: 1, max: 200 },
    architecture: { max: 10_000 },
    url: { max: 500 },
    releaseInfo: { max: 300 },
    caption: { max: 200 },
  },
  projectTaxonomy: {
    name: { min: 1, max: 60 },
  },
} as const;

export const projectCountLimits = {
  features: 20,
  images: 20,
} as const;

// ConvexError carries the field name to clients; plain Error messages are redacted in production.
export function throwFieldError(fieldName: string, message: string): never {
  throw new ConvexError({ field: fieldName, message });
}

export function validateStringLength(fieldName: string, value: string, limits: LengthLimits) {
  if (limits.min !== undefined && value.length < limits.min) {
    throwFieldError(
      fieldName,
      limits.min === 1 ? "is required" : `must be at least ${limits.min} characters`,
    );
  }

  if (limits.max !== undefined && value.length > limits.max) {
    throwFieldError(fieldName, `must be ${limits.max} characters or fewer`);
  }
}

function parseCalendarDate(
  fieldName: string,
  value: string,
  normalizeYearMonthToFirstDay: boolean,
) {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) {
    throwFieldError(fieldName, "must be YYYY-MM-DD or YYYY-MM");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const hasDay = typeof match[3] === "string";
  const day = hasDay ? Number(match[3]) : 1;

  if (!normalizeYearMonthToFirstDay && !hasDay) {
    throwFieldError(fieldName, "must include a day value");
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throwFieldError(fieldName, "must be a real calendar date");
  }

  return {
    date,
    precision: hasDay ? "day" : "month",
  } as const;
}

export function validateCalendarDate(fieldName: string, value: string) {
  parseCalendarDate(fieldName, value, true);
}

export function compareCalendarDates(a: string, b: string) {
  const parsedA = parseCalendarDate("date", a, true);
  const parsedB = parseCalendarDate("date", b, true);

  const timeA = parsedA.date.getTime();
  const timeB = parsedB.date.getTime();
  if (timeA === timeB) {
    return 0;
  }

  return timeA < timeB ? -1 : 1;
}

export function validateDateRange(
  startFieldName: string,
  startDate: string | undefined,
  endFieldName: string,
  endDate: string | undefined,
) {
  if (!startDate || !endDate) {
    return;
  }

  if (compareCalendarDates(endDate, startDate) < 0) {
    throwFieldError(endFieldName, `must not be before ${startFieldName}`);
  }
}

export function validateHttpsUrl(fieldName: string, value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throwFieldError(fieldName, "must be a valid URL");
  }

  if (url.protocol !== "https:") {
    throwFieldError(fieldName, "must use https");
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(fieldName: string, value: string) {
  if (!EMAIL_PATTERN.test(value)) {
    throwFieldError(fieldName, "must be a valid email address");
  }
}

export type ProfileLinkInput = {
  label: string;
  url: string;
  kind: "github" | "linkedin" | "website" | "other";
};

export function validateProfileLinks(links: ProfileLinkInput[]) {
  links.forEach((link, index) => {
    validateStringLength(`links[${index}].label`, link.label, fieldLimits.profile.linkLabel);
    validateHttpsUrl(`links[${index}].url`, link.url);
  });
}

export function validateSlug(fieldName: string, value: string) {
  validateStringLength(fieldName, value, fieldLimits.slug);
  if (!isValidSlug(value, fieldLimits.slug.max)) {
    throwFieldError(fieldName, "must use lowercase letters, numbers, and single hyphens");
  }
}

export function validateProjectUrl(fieldName: string, value: string) {
  validateStringLength(fieldName, value, fieldLimits.projects.url);
  validateHttpsUrl(fieldName, value);
}

export function validateFeatures(features: string[]) {
  if (features.length > projectCountLimits.features) {
    throwFieldError("features", `must have ${projectCountLimits.features} items or fewer`);
  }
  features.forEach((feature, index) => {
    validateStringLength(`features[${index}]`, feature, fieldLimits.projects.feature);
  });
}

export type ProjectFields = {
  title: string;
  slug: string;
  summary: string;
  description: string;
  objectives?: string;
  features: string[];
  architecture?: string;
  repoUrl?: string;
  liveUrl?: string;
  documentationUrl?: string;
  releaseInfo?: string;
};

// Callers trim and clear blank optional values first, so an optional field is either absent or valid.
export function validateProjectFields(fields: ProjectFields) {
  const limits = fieldLimits.projects;
  validateStringLength("title", fields.title, limits.title);
  validateSlug("slug", fields.slug);
  validateStringLength("summary", fields.summary, limits.summary);
  validateStringLength("description", fields.description, limits.description);
  if (fields.objectives !== undefined) {
    validateStringLength("objectives", fields.objectives, limits.objectives);
  }
  validateFeatures(fields.features);
  if (fields.architecture !== undefined) {
    validateStringLength("architecture", fields.architecture, limits.architecture);
  }
  if (fields.releaseInfo !== undefined) {
    validateStringLength("releaseInfo", fields.releaseInfo, limits.releaseInfo);
  }
  if (fields.repoUrl !== undefined) {
    validateProjectUrl("repoUrl", fields.repoUrl);
  }
  if (fields.liveUrl !== undefined) {
    validateProjectUrl("liveUrl", fields.liveUrl);
  }
  if (fields.documentationUrl !== undefined) {
    validateProjectUrl("documentationUrl", fields.documentationUrl);
  }
}

export function validateCaption(caption: string | undefined) {
  if (caption !== undefined) {
    validateStringLength("caption", caption, fieldLimits.projects.caption);
  }
}

export function validateTaxonomyName(name: string) {
  validateStringLength("name", name, fieldLimits.projectTaxonomy.name);
}

// `attached` is the number of images the project already has; one more must still fit.
export function assertImageCapacity(attached: number) {
  if (attached >= projectCountLimits.images) {
    throwFieldError("images", `a project can have at most ${projectCountLimits.images} images`);
  }
}

export async function requireCategory(
  ctx: QueryCtx | MutationCtx,
  categoryId: Id<"projectCategories">,
) {
  const category = await ctx.db.get(categoryId);
  if (category === null) {
    throwFieldError("categoryId", "was not found");
  }
  return category;
}

// A project may have no technologies, but every listed one must exist and appear once.
export async function requireTechnologies(
  ctx: QueryCtx | MutationCtx,
  technologyIds: Id<"projectTechnologies">[],
) {
  if (new Set(technologyIds).size !== technologyIds.length) {
    throwFieldError("technologyIds", "must not repeat a technology");
  }
  for (const technologyId of technologyIds) {
    if ((await ctx.db.get(technologyId)) === null) {
      throwFieldError("technologyIds", "includes a technology that was not found");
    }
  }
}
