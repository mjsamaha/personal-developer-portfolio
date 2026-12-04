import { query } from "./_generated/server";

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("certifications")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      name: row.name,
      issuer: row.issuer,
      issuedDate: row.issuedDate,
      expiresDate: row.expiresDate,
      credentialUrl: row.credentialUrl,
    }));
  },
});
