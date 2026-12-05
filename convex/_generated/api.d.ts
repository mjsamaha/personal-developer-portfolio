/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as access from "../access.js";
import type * as admin from "../admin.js";
import type * as certifications from "../certifications.js";
import type * as education from "../education.js";
import type * as experiences from "../experiences.js";
import type * as lib_adminEntries from "../lib/adminEntries.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_ordering from "../lib/ordering.js";
import type * as lib_projectMemberships from "../lib/projectMemberships.js";
import type * as lib_slugs from "../lib/slugs.js";
import type * as lib_taxonomy from "../lib/taxonomy.js";
import type * as lib_validators from "../lib/validators.js";
import type * as profile from "../profile.js";
import type * as projectCategories from "../projectCategories.js";
import type * as projectTechnologies from "../projectTechnologies.js";
import type * as projects from "../projects.js";
import type * as skills from "../skills.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  access: typeof access;
  admin: typeof admin;
  certifications: typeof certifications;
  education: typeof education;
  experiences: typeof experiences;
  "lib/adminEntries": typeof lib_adminEntries;
  "lib/audit": typeof lib_audit;
  "lib/auth": typeof lib_auth;
  "lib/ordering": typeof lib_ordering;
  "lib/projectMemberships": typeof lib_projectMemberships;
  "lib/slugs": typeof lib_slugs;
  "lib/taxonomy": typeof lib_taxonomy;
  "lib/validators": typeof lib_validators;
  profile: typeof profile;
  projectCategories: typeof projectCategories;
  projectTechnologies: typeof projectTechnologies;
  projects: typeof projects;
  skills: typeof skills;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
