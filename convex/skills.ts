import { query } from "./_generated/server";

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("skills")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    // _creationTime lets the page keep the first-entered casing for a category label.
    return rows.map((row) => ({
      _id: row._id,
      _creationTime: row._creationTime,
      name: row.name,
      group: row.group,
    }));
  },
});
