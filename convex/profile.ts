import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { writeAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import {
  fieldLimits,
  profileLink,
  status,
  validateEmail,
  validateProfileLinks,
  validateStringLength,
} from "./lib/validators";

export const getPublished = query({
  args: {},
  handler: async (ctx) => {
    const profile = await ctx.db
      .query("profile")
      .withIndex("by_status_key", (q) => q.eq("status", "published").eq("key", "main"))
      .first();

    if (profile === null) {
      return null;
    }

    return {
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location,
      email: profile.email,
      links: profile.links,
      publishedAt: profile.publishedAt,
    };
  },
});

export const adminGet = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db
      .query("profile")
      .withIndex("by_key", (q) => q.eq("key", "main"))
      .first();
  },
});

function blankToUndefined(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const adminSave = mutation({
  args: {
    displayName: v.string(),
    headline: v.string(),
    bio: v.string(),
    location: v.optional(v.string()),
    email: v.optional(v.string()),
    links: v.array(profileLink),
    status,
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const next = {
      displayName: args.displayName.trim(),
      headline: args.headline.trim(),
      bio: args.bio.trim(),
      location: blankToUndefined(args.location),
      email: blankToUndefined(args.email),
      links: args.links.map((link) => ({
        label: link.label.trim(),
        url: link.url.trim(),
        kind: link.kind,
      })),
      status: args.status,
    };

    validateStringLength("displayName", next.displayName, fieldLimits.profile.displayName);
    validateStringLength("headline", next.headline, fieldLimits.profile.headline);
    validateStringLength("bio", next.bio, fieldLimits.profile.bio);
    if (next.location !== undefined) {
      validateStringLength("location", next.location, fieldLimits.profile.location);
    }
    if (next.email !== undefined) {
      validateEmail("email", next.email);
    }
    validateProfileLinks(next.links);

    const existing = await ctx.db
      .query("profile")
      .withIndex("by_key", (q) => q.eq("key", "main"))
      .first();

    const now = Date.now();
    const stampsPublishedAt = next.status === "published" && existing?.publishedAt === undefined;
    const publishedAt = stampsPublishedAt ? now : existing?.publishedAt;

    const changedFields: string[] = [];
    const track = (field: string, before: unknown, after: unknown) => {
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        changedFields.push(field);
      }
    };
    track("displayName", existing?.displayName, next.displayName);
    track("headline", existing?.headline, next.headline);
    track("bio", existing?.bio, next.bio);
    track("location", existing?.location, next.location);
    track("email", existing?.email, next.email);
    // Stored objects may come back with keys in a different order, so compare links by value.
    const linkTuples = (links: typeof next.links | undefined) =>
      links?.map((link) => [link.label, link.url, link.kind]);
    track("links", linkTuples(existing?.links), linkTuples(next.links));
    track("status", existing?.status, next.status);
    if (stampsPublishedAt) {
      changedFields.push("publishedAt");
    }

    let id;
    if (existing === null) {
      id = await ctx.db.insert("profile", { key: "main", ...next, publishedAt, updatedAt: now });
    } else {
      id = existing._id;
      // Patching with undefined removes an optional field, which is how a cleared value is saved.
      await ctx.db.patch(id, { ...next, publishedAt, updatedAt: now });
    }

    await writeAudit(ctx, {
      actorId,
      action: "profile.save",
      entityTable: "profile",
      entityId: id,
      changedFields,
    });

    return await ctx.db.get(id);
  },
});
