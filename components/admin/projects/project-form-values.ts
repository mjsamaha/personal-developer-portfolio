import { collectFieldErrors, type FieldErrors } from "@/components/admin/portfolio/form-utils";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { slugify } from "@/convex/lib/slugs";
import {
  fieldLimits,
  throwFieldError,
  validateFeatures,
  validateProjectUrl,
  validateSlug,
  validateStringLength,
} from "@/convex/lib/validators";

export type ProjectStageValue = Doc<"projects">["stage"];

// Everything is held as text so a half-typed form never loses input; conversion happens on save.
export type ProjectFormValues = {
  title: string;
  slug: string;
  summary: string;
  description: string;
  objectives: string;
  features: string;
  architecture: string;
  repoUrl: string;
  liveUrl: string;
  documentationUrl: string;
  releaseInfo: string;
  stage: ProjectStageValue;
  categoryId: string;
  technologyIds: string[];
};

export const STAGE_OPTIONS: ReadonlyArray<{ value: ProjectStageValue; label: string }> = [
  { value: "planned", label: "Planned" },
  { value: "in-progress", label: "In progress" },
  { value: "released", label: "Released" },
  { value: "archived", label: "Archived" },
];

export const emptyProjectValues: ProjectFormValues = {
  title: "",
  slug: "",
  summary: "",
  description: "",
  objectives: "",
  features: "",
  architecture: "",
  repoUrl: "",
  liveUrl: "",
  documentationUrl: "",
  releaseInfo: "",
  stage: "planned",
  categoryId: "",
  technologyIds: [],
};

export function projectToFormValues(project: Doc<"projects">): ProjectFormValues {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    description: project.description,
    objectives: project.objectives ?? "",
    features: project.features.join("\n"),
    architecture: project.architecture ?? "",
    repoUrl: project.repoUrl ?? "",
    liveUrl: project.liveUrl ?? "",
    documentationUrl: project.documentationUrl ?? "",
    releaseInfo: project.releaseInfo ?? "",
    stage: project.stage,
    categoryId: project.categoryId,
    technologyIds: project.technologyIds,
  };
}

// One feature per line; blank lines are not features.
export function parseFeatures(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

// Proposes an address from the title while the slug has not been edited by hand.
export function suggestSlug(title: string) {
  return slugify(title);
}

const present = (value: string) => (value.trim() === "" ? undefined : value.trim());

export function toCreateArgs(values: ProjectFormValues) {
  return {
    title: values.title,
    slug: present(values.slug),
    summary: values.summary,
    description: values.description,
    objectives: present(values.objectives),
    features: parseFeatures(values.features),
    architecture: present(values.architecture),
    repoUrl: present(values.repoUrl),
    liveUrl: present(values.liveUrl),
    documentationUrl: present(values.documentationUrl),
    releaseInfo: present(values.releaseInfo),
    stage: values.stage,
    categoryId: values.categoryId as Id<"projectCategories">,
    technologyIds: values.technologyIds as Id<"projectTechnologies">[],
  };
}

// An update sends every field: a blank optional value clears it on the server.
export function toUpdateArgs(id: Id<"projects">, values: ProjectFormValues) {
  return {
    id,
    title: values.title,
    slug: values.slug,
    summary: values.summary,
    description: values.description,
    objectives: values.objectives,
    features: parseFeatures(values.features),
    architecture: values.architecture,
    repoUrl: values.repoUrl,
    liveUrl: values.liveUrl,
    documentationUrl: values.documentationUrl,
    releaseInfo: values.releaseInfo,
    stage: values.stage,
    categoryId: values.categoryId as Id<"projectCategories">,
    technologyIds: values.technologyIds as Id<"projectTechnologies">[],
  };
}

// The form edits features as one list, so an error on any item is reported on that field.
export function formFieldName(field: string) {
  return field.startsWith("features[") ? "features" : field;
}

// Runs the validators the backend uses so every problem shows at once.
export function validateProjectForm(values: ProjectFormValues): FieldErrors {
  const limits = fieldLimits.projects;
  const errors = collectFieldErrors((check) => {
    check(() => validateStringLength("title", values.title.trim(), limits.title));
    check(() => validateSlug("slug", values.slug.trim()));
    check(() => validateStringLength("summary", values.summary.trim(), limits.summary));
    check(() => validateStringLength("description", values.description.trim(), limits.description));
    check(() => validateStringLength("objectives", values.objectives.trim(), limits.objectives));
    check(() =>
      validateStringLength("architecture", values.architecture.trim(), limits.architecture),
    );
    check(() => validateStringLength("releaseInfo", values.releaseInfo.trim(), limits.releaseInfo));
    check(() => validateFeatures(parseFeatures(values.features)));
    for (const name of ["repoUrl", "liveUrl", "documentationUrl"] as const) {
      if (values[name].trim() !== "") {
        check(() => validateProjectUrl(name, values[name].trim()));
      }
    }
    check(() => {
      if (values.categoryId === "") {
        throwFieldError("categoryId", "is required");
      }
    });
  });

  const normalized: FieldErrors = {};
  for (const [field, message] of Object.entries(errors)) {
    normalized[formFieldName(field)] ??= message;
  }
  return normalized;
}
