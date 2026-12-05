import type { FunctionArgs } from "convex/server";
import { collectFieldErrors } from "@/components/admin/portfolio/form-utils";
import type { EntryConfig } from "@/components/admin/portfolio/entry-config";
import type { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import {
  fieldLimits,
  validateCalendarDate,
  validateDateRange,
  validateHttpsUrl,
  validateStringLength,
} from "@/convex/lib/validators";
import { formatDateRange } from "@/lib/portfolio/dates";

const DATE_HINT = "YYYY-MM or YYYY-MM-DD.";

type Check = (validator: () => void) => void;

// Optional values that are left blank are omitted on create; on update a blank value clears the field.
function blankToUndefined(value: string) {
  return value.trim() === "" ? undefined : value;
}

function optionalLength(
  check: Check,
  name: string,
  value: string,
  limits: Parameters<typeof validateStringLength>[2],
) {
  if (value.trim() !== "") {
    check(() => validateStringLength(name, value.trim(), limits));
  }
}

function optionalDate(check: Check, name: string, value: string) {
  if (value.trim() !== "") {
    check(() => validateCalendarDate(name, value.trim()));
  }
}

function dateRange(check: Check, startName: string, start: string, endName: string, end: string) {
  check(() => {
    if (start.trim() !== "" && end.trim() !== "") {
      validateCalendarDate(startName, start.trim());
      validateCalendarDate(endName, end.trim());
      validateDateRange(startName, start.trim(), endName, end.trim());
    }
  });
}

type Experience = Doc<"experiences">;
type Education = Doc<"education">;
type Skill = Doc<"skills">;
type Certification = Doc<"certifications">;

export const experienceConfig: EntryConfig<
  Experience,
  FunctionArgs<typeof api.experiences.adminCreate>,
  FunctionArgs<typeof api.experiences.adminUpdate>
> = {
  singular: "experience",
  heading: "Experience",
  basePath: "/admin/portfolio/experience",
  fields: [
    { name: "company", label: "Company", control: "text" },
    { name: "title", label: "Title", control: "text" },
    { name: "location", label: "Location (optional)", control: "text", optional: true },
    { name: "startDate", label: "Start date", control: "date", hint: DATE_HINT },
    {
      name: "endDate",
      label: "End date (optional)",
      control: "date",
      optional: true,
      hint: `${DATE_HINT} Leave blank for a current role.`,
    },
    { name: "summary", label: "Summary", control: "markdown" },
  ],
  validate: (v) =>
    collectFieldErrors((check) => {
      check(() =>
        validateStringLength("company", v.company.trim(), fieldLimits.experiences.company),
      );
      check(() => validateStringLength("title", v.title.trim(), fieldLimits.experiences.title));
      optionalLength(check, "location", v.location, fieldLimits.experiences.location);
      check(() =>
        validateStringLength("summary", v.summary.trim(), fieldLimits.experiences.summary),
      );
      check(() => validateStringLength("startDate", v.startDate.trim(), { min: 1 }));
      optionalDate(check, "startDate", v.startDate);
      optionalDate(check, "endDate", v.endDate);
      dateRange(check, "startDate", v.startDate, "endDate", v.endDate);
    }),
  initialValues: (doc) => ({
    company: doc?.company ?? "",
    title: doc?.title ?? "",
    location: doc?.location ?? "",
    startDate: doc?.startDate ?? "",
    endDate: doc?.endDate ?? "",
    summary: doc?.summary ?? "",
  }),
  toCreateArgs: (v) => ({
    company: v.company,
    title: v.title,
    location: blankToUndefined(v.location),
    startDate: v.startDate,
    endDate: blankToUndefined(v.endDate),
    summary: v.summary,
  }),
  toUpdateArgs: (id, v) => ({
    id,
    company: v.company,
    title: v.title,
    location: v.location,
    startDate: v.startDate,
    endDate: v.endDate,
    summary: v.summary,
  }),
  itemName: (doc) => `${doc.title} at ${doc.company}`,
  itemDetail: (doc) => formatDateRange(doc.startDate, doc.endDate, { presentWhenOpen: true }),
};

export const educationConfig: EntryConfig<
  Education,
  FunctionArgs<typeof api.education.adminCreate>,
  FunctionArgs<typeof api.education.adminUpdate>
> = {
  singular: "education entry",
  heading: "Education",
  basePath: "/admin/portfolio/education",
  fields: [
    { name: "institution", label: "Institution", control: "text" },
    { name: "credential", label: "Credential", control: "text" },
    { name: "field", label: "Field of study (optional)", control: "text", optional: true },
    {
      name: "startDate",
      label: "Start date (optional)",
      control: "date",
      optional: true,
      hint: DATE_HINT,
    },
    {
      name: "endDate",
      label: "End date (optional)",
      control: "date",
      optional: true,
      hint: DATE_HINT,
    },
    { name: "summary", label: "Summary (optional)", control: "markdown", optional: true },
  ],
  validate: (v) =>
    collectFieldErrors((check) => {
      check(() =>
        validateStringLength(
          "institution",
          v.institution.trim(),
          fieldLimits.education.institution,
        ),
      );
      check(() =>
        validateStringLength("credential", v.credential.trim(), fieldLimits.education.credential),
      );
      optionalLength(check, "field", v.field, fieldLimits.education.field);
      optionalLength(check, "summary", v.summary, fieldLimits.education.summary);
      optionalDate(check, "startDate", v.startDate);
      optionalDate(check, "endDate", v.endDate);
      dateRange(check, "startDate", v.startDate, "endDate", v.endDate);
    }),
  initialValues: (doc) => ({
    institution: doc?.institution ?? "",
    credential: doc?.credential ?? "",
    field: doc?.field ?? "",
    startDate: doc?.startDate ?? "",
    endDate: doc?.endDate ?? "",
    summary: doc?.summary ?? "",
  }),
  toCreateArgs: (v) => ({
    institution: v.institution,
    credential: v.credential,
    field: blankToUndefined(v.field),
    startDate: blankToUndefined(v.startDate),
    endDate: blankToUndefined(v.endDate),
    summary: blankToUndefined(v.summary),
  }),
  toUpdateArgs: (id, v) => ({
    id,
    institution: v.institution,
    credential: v.credential,
    field: v.field,
    startDate: v.startDate,
    endDate: v.endDate,
    summary: v.summary,
  }),
  itemName: (doc) => `${doc.credential}, ${doc.institution}`,
  itemDetail: (doc) => formatDateRange(doc.startDate, doc.endDate),
};

export const skillConfig: EntryConfig<
  Skill,
  FunctionArgs<typeof api.skills.adminCreate>,
  FunctionArgs<typeof api.skills.adminUpdate>
> = {
  singular: "skill",
  heading: "Skills",
  basePath: "/admin/portfolio/skills",
  fields: [
    { name: "name", label: "Skill", control: "text" },
    {
      name: "group",
      label: "Category",
      control: "text",
      hint: "Free text. Skills share a category when the names match ignoring case and spacing; a new name creates a new category.",
    },
  ],
  scopeNote: "Reordering moves a skill within its category.",
  validate: (v) =>
    collectFieldErrors((check) => {
      check(() => validateStringLength("name", v.name.trim(), fieldLimits.skills.name));
      check(() => validateStringLength("group", v.group.trim(), fieldLimits.skills.group));
    }),
  initialValues: (doc) => ({ name: doc?.name ?? "", group: doc?.group ?? "" }),
  toCreateArgs: (v) => ({ name: v.name, group: v.group }),
  toUpdateArgs: (id, v) => ({ id, name: v.name, group: v.group }),
  itemName: (doc) => doc.name,
  itemDetail: (doc) => `Category: ${doc.group}`,
  scopeKey: (doc) => doc.group.trim().toLowerCase(),
};

export const certificationConfig: EntryConfig<
  Certification,
  FunctionArgs<typeof api.certifications.adminCreate>,
  FunctionArgs<typeof api.certifications.adminUpdate>
> = {
  singular: "certification",
  heading: "Certifications",
  basePath: "/admin/portfolio/certifications",
  fields: [
    { name: "name", label: "Name", control: "text" },
    { name: "issuer", label: "Issuer", control: "text" },
    {
      name: "issuedDate",
      label: "Issued (optional)",
      control: "date",
      optional: true,
      hint: DATE_HINT,
    },
    {
      name: "expiresDate",
      label: "Expires (optional)",
      control: "date",
      optional: true,
      hint: `${DATE_HINT} Leave blank if it does not expire.`,
    },
    {
      name: "credentialUrl",
      label: "Verification link (optional)",
      control: "url",
      optional: true,
      hint: "Must start with https://.",
    },
  ],
  validate: (v) =>
    collectFieldErrors((check) => {
      check(() => validateStringLength("name", v.name.trim(), fieldLimits.certifications.name));
      check(() =>
        validateStringLength("issuer", v.issuer.trim(), fieldLimits.certifications.issuer),
      );
      optionalDate(check, "issuedDate", v.issuedDate);
      optionalDate(check, "expiresDate", v.expiresDate);
      dateRange(check, "issuedDate", v.issuedDate, "expiresDate", v.expiresDate);
      if (v.credentialUrl.trim() !== "") {
        check(() => validateHttpsUrl("credentialUrl", v.credentialUrl.trim()));
      }
    }),
  initialValues: (doc) => ({
    name: doc?.name ?? "",
    issuer: doc?.issuer ?? "",
    issuedDate: doc?.issuedDate ?? "",
    expiresDate: doc?.expiresDate ?? "",
    credentialUrl: doc?.credentialUrl ?? "",
  }),
  toCreateArgs: (v) => ({
    name: v.name,
    issuer: v.issuer,
    issuedDate: blankToUndefined(v.issuedDate),
    expiresDate: blankToUndefined(v.expiresDate),
    credentialUrl: blankToUndefined(v.credentialUrl),
  }),
  toUpdateArgs: (id, v) => ({
    id,
    name: v.name,
    issuer: v.issuer,
    issuedDate: v.issuedDate,
    expiresDate: v.expiresDate,
    credentialUrl: v.credentialUrl,
  }),
  itemName: (doc) => doc.name,
  itemDetail: (doc) => doc.issuer,
};
