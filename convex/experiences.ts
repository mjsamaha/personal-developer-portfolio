import { query } from "./_generated/server";

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    // The index ends in _creationTime, so equal sortOrder values keep a stable order.
    const rows = await ctx.db
      .query("experiences")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      company: row.company,
      title: row.title,
      location: row.location,
      startDate: row.startDate,
      endDate: row.endDate,
      summary: row.summary,
    }));
  },
});
