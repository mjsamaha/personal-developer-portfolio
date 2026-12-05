import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

type ProjectMembershipSource = Pick<
  Doc<"projects">,
  "_id" | "categoryId" | "technologyIds" | "status"
>;

// Brings the derived technology rows in line with the project. It runs inside the same
// transaction as every project write that can affect them, so the index never disagrees with
// the project. Unchanged rows are left alone.
export async function syncMemberships(ctx: MutationCtx, project: ProjectMembershipSource) {
  const existing = await ctx.db
    .query("projectTechnologyMemberships")
    .withIndex("by_projectId", (q) => q.eq("projectId", project._id))
    .collect();

  const wanted = new Set<Id<"projectTechnologies">>(project.technologyIds);
  const kept = new Set<Id<"projectTechnologies">>();

  for (const row of existing) {
    if (!wanted.has(row.technologyId) || kept.has(row.technologyId)) {
      await ctx.db.delete(row._id);
      continue;
    }
    kept.add(row.technologyId);
    if (row.categoryId !== project.categoryId || row.status !== project.status) {
      await ctx.db.patch(row._id, { categoryId: project.categoryId, status: project.status });
    }
  }

  for (const technologyId of project.technologyIds) {
    if (!kept.has(technologyId)) {
      await ctx.db.insert("projectTechnologyMemberships", {
        projectId: project._id,
        technologyId,
        categoryId: project.categoryId,
        status: project.status,
      });
    }
  }
}

export async function deleteMemberships(ctx: MutationCtx, projectId: Id<"projects">) {
  const rows = await ctx.db
    .query("projectTechnologyMemberships")
    .withIndex("by_projectId", (q) => q.eq("projectId", projectId))
    .collect();
  for (const row of rows) {
    await ctx.db.delete(row._id);
  }
}
