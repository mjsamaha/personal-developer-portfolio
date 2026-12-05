import { describe, expect, it } from "vitest";
import {
  emptyProjectValues,
  parseFeatures,
  suggestSlug,
  toCreateArgs,
  toUpdateArgs,
  validateProjectForm,
  type ProjectFormValues,
} from "@/components/admin/projects/project-form-values";
import type { Id } from "@/convex/_generated/dataModel";

const valid: ProjectFormValues = {
  ...emptyProjectValues,
  title: "Portfolio Site",
  slug: "portfolio-site",
  summary: "A personal site",
  description: "Details",
  categoryId: "category-id",
};

describe("project form values", () => {
  it("proposes an ASCII slug from the title", () => {
    expect(suggestSlug("  My Café: App!  ")).toBe("my-cafe-app");
  });

  it("reports every invalid field at once, with feature errors on the features field", () => {
    const errors = validateProjectForm({
      ...valid,
      title: "",
      summary: "x".repeat(301),
      repoUrl: "http://example.com",
      features: Array.from({ length: 21 }, (_, i) => `feature ${i}`).join("\n"),
      categoryId: "",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "categoryId",
      "features",
      "repoUrl",
      "summary",
      "title",
    ]);
  });

  it("accepts a minimal valid form", () => {
    expect(validateProjectForm(valid)).toEqual({});
  });

  it("drops blank feature lines", () => {
    expect(parseFeatures(" One \n\n  \nTwo")).toEqual(["One", "Two"]);
  });

  it("omits blank optional values on create but sends them to clear on update", () => {
    const create = toCreateArgs({ ...valid, slug: " ", objectives: "  " });
    expect(create.slug).toBeUndefined();
    expect(create.objectives).toBeUndefined();

    const update = toUpdateArgs("project-id" as Id<"projects">, { ...valid, objectives: "" });
    expect(update.objectives).toBe("");
  });
});
