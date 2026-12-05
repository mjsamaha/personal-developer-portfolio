import { query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    // nameKey is the lowercased name, so its index order is the alphabetical order.
    return await ctx.db.query("projectTechnologies").withIndex("by_nameKey").collect();
  },
});
