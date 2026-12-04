import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { profileLink, status } from "./lib/validators";

export default defineSchema({
  auditLogs: defineTable({
    actorId: v.string(),
    action: v.string(),
    entityTable: v.string(),
    entityId: v.string(),
    summary: v.optional(v.string()),
    changedFields: v.optional(v.array(v.string())),
  }).index("by_entity", ["entityTable", "entityId"]),

  profile: defineTable({
    key: v.literal("main"),
    displayName: v.string(),
    headline: v.string(),
    bio: v.string(),
    location: v.optional(v.string()),
    email: v.optional(v.string()),
    links: v.array(profileLink),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_status_key", ["status", "key"]),

  experiences: defineTable({
    company: v.string(),
    title: v.string(),
    location: v.optional(v.string()),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    summary: v.string(),
    sortOrder: v.number(),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_status_sortOrder", ["status", "sortOrder"]),

  education: defineTable({
    institution: v.string(),
    credential: v.string(),
    field: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    summary: v.optional(v.string()),
    sortOrder: v.number(),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_status_sortOrder", ["status", "sortOrder"]),

  skills: defineTable({
    name: v.string(),
    group: v.string(),
    sortOrder: v.number(),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_status_sortOrder", ["status", "sortOrder"]),

  certifications: defineTable({
    name: v.string(),
    issuer: v.string(),
    issuedDate: v.optional(v.string()),
    expiresDate: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
    sortOrder: v.number(),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_status_sortOrder", ["status", "sortOrder"]),
});
