import { query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { compareAdminOrder } from "./lib/ordering";

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("projectCategories").collect();
    return rows.sort(compareAdminOrder);
  },
});
