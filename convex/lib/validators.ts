import { ConvexError, v } from "convex/values";

export const status = v.union(
  v.literal("draft"),
  v.literal("review"),
  v.literal("published"),
  v.literal("archived"),
);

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
} as const;

// ConvexError carries the field name to clients; plain Error messages are redacted in production.
function throwFieldError(fieldName: string, message: string): never {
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
