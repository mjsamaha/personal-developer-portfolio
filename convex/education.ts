import { query } from "./_generated/server";

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("education")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      institution: row.institution,
      credential: row.credential,
      field: row.field,
      startDate: row.startDate,
      endDate: row.endDate,
      summary: row.summary,
    }));
  },
});
