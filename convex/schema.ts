import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { profileLink, projectStage, status } from "./lib/validators";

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

  // Only projects carry a publishing status; images (added with the media dependency) inherit
  // it, and categories and technologies are reference tables reached through published projects.
  projects: defineTable({
    slug: v.string(),
    title: v.string(),
    summary: v.string(),
    description: v.string(),
    objectives: v.optional(v.string()),
    features: v.array(v.string()),
    architecture: v.optional(v.string()),
    repoUrl: v.optional(v.string()),
    liveUrl: v.optional(v.string()),
    documentationUrl: v.optional(v.string()),
    stage: projectStage,
    releaseInfo: v.optional(v.string()),
    categoryId: v.id("projectCategories"),
    technologyIds: v.array(v.id("projectTechnologies")),
    featured: v.boolean(),
    sortOrder: v.number(),
    status,
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_status_slug", ["status", "slug"])
    .index("by_status_sortOrder", ["status", "sortOrder"])
    .index("by_status_categoryId", ["status", "categoryId"]),

  // nameKey is the trimmed, lowercased name so uniqueness can be checked through an index.
  projectCategories: defineTable({
    name: v.string(),
    nameKey: v.string(),
    slug: v.string(),
    sortOrder: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_nameKey", ["nameKey"]),

  projectTechnologies: defineTable({
    name: v.string(),
    nameKey: v.string(),
    slug: v.string(),
  })
    .index("by_slug", ["slug"])
    .index("by_nameKey", ["nameKey"]),

  // Derived from projects.technologyIds and written in the same transaction as every project
  // change that affects it. It exists because an array field cannot be indexed, and it never
  // has a lifecycle or an editing surface of its own.
  projectTechnologyMemberships: defineTable({
    projectId: v.id("projects"),
    technologyId: v.id("projectTechnologies"),
    categoryId: v.id("projectCategories"),
    status,
  })
    .index("by_projectId", ["projectId"])
    .index("by_technologyId", ["technologyId"])
    .index("by_status_technologyId_categoryId", ["status", "technologyId", "categoryId"]),
});
