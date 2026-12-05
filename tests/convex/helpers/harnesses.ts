import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { AdminHarness } from "./admin-contract";

type Status = "draft" | "review" | "published" | "archived";

function experiencesRow(company: string, sortOrder: number, status: Status) {
  return {
    company,
    title: "Engineer",
    startDate: "2020-01",
    summary: `${company} summary`,
    sortOrder,
    status,
    updatedAt: 1,
  };
}

const experiencesValidCreate = {
  company: "Acme Test Co",
  title: "Staff Engineer",
  location: "Remote Land",
  startDate: "2020-01",
  endDate: "2022-06",
  summary: "Built private things",
};

export const experiencesHarness: AdminHarness = {
  table: "experiences",
  list: (t, status) => t.query(api.experiences.adminList, status ? { status } : {}),
  published: (t) => t.query(api.experiences.listPublished, {}),
  create: (t, fields) =>
    t.mutation(api.experiences.adminCreate, {
      ...experiencesValidCreate,
      ...fields,
    } as typeof experiencesValidCreate),
  update: (t, id, fields) =>
    t.mutation(api.experiences.adminUpdate, { id: id as Id<"experiences">, ...fields }),
  setStatus: (t, id, status) =>
    t.mutation(api.experiences.adminSetStatus, { id: id as Id<"experiences">, status }),
  move: (t, id, direction) =>
    t.mutation(api.experiences.adminMove, { id: id as Id<"experiences">, direction }),
  remove: (t, id, confirmDelete) =>
    t.mutation(api.experiences.adminRemove, { id: id as Id<"experiences">, confirmDelete }),
  seed: (t, options) =>
    t.run((ctx) =>
      ctx.db.insert("experiences", { ...experiencesRow("Seed", 0, "draft"), ...options }),
    ),
  validCreate: experiencesValidCreate,
  invalidCreates: [
    ["a missing company", { company: "  " }, "company"],
    ["an over-length title", { title: "x".repeat(161) }, "title"],
    ["a missing summary", { summary: "" }, "summary"],
    ["an over-length summary", { summary: "x".repeat(5_001) }, "summary"],
    ["an over-length location", { location: "x".repeat(101) }, "location"],
    ["a missing start date", { startDate: "" }, "startDate"],
    ["an impossible start date", { startDate: "2020-02-31" }, "startDate"],
    ["an end date before the start date", { endDate: "2019-12" }, "endDate"],
  ],
  invalidUpdates: [
    ["an emptied company", { company: "" }, "company"],
    ["an over-length summary", { summary: "x".repeat(5_001) }, "summary"],
    ["an end date before the stored start date", { endDate: "2019-12" }, "endDate"],
    ["a start date after the stored end date", { startDate: "2023-01" }, "endDate"],
  ],
  update1: { field: "title", value: "Principal Engineer" },
};

function educationRow(institution: string, sortOrder: number, status: Status) {
  return { institution, credential: "BSc", sortOrder, status, updatedAt: 1 };
}

const educationValidCreate = {
  institution: "Test University",
  credential: "BSc Honours",
  field: "Computer Science",
  startDate: "2014-09",
  endDate: "2018-06",
  summary: "Private thesis notes",
};

export const educationHarness: AdminHarness = {
  table: "education",
  list: (t, status) => t.query(api.education.adminList, status ? { status } : {}),
  published: (t) => t.query(api.education.listPublished, {}),
  create: (t, fields) =>
    t.mutation(api.education.adminCreate, {
      ...educationValidCreate,
      ...fields,
    } as typeof educationValidCreate),
  update: (t, id, fields) =>
    t.mutation(api.education.adminUpdate, { id: id as Id<"education">, ...fields }),
  setStatus: (t, id, status) =>
    t.mutation(api.education.adminSetStatus, { id: id as Id<"education">, status }),
  move: (t, id, direction) =>
    t.mutation(api.education.adminMove, { id: id as Id<"education">, direction }),
  remove: (t, id, confirmDelete) =>
    t.mutation(api.education.adminRemove, { id: id as Id<"education">, confirmDelete }),
  seed: (t, options) =>
    t.run((ctx) => ctx.db.insert("education", { ...educationRow("Seed", 0, "draft"), ...options })),
  validCreate: educationValidCreate,
  invalidCreates: [
    ["a missing institution", { institution: " " }, "institution"],
    ["an over-length credential", { credential: "x".repeat(161) }, "credential"],
    ["an over-length field", { field: "x".repeat(161) }, "field"],
    ["an over-length summary", { summary: "x".repeat(5_001) }, "summary"],
    ["an invalid start date", { startDate: "2014-13" }, "startDate"],
    ["an end date before the start date", { endDate: "2014-08" }, "endDate"],
  ],
  invalidUpdates: [
    ["an emptied credential", { credential: "" }, "credential"],
    ["an end date before the stored start date", { endDate: "2014-08" }, "endDate"],
  ],
  update1: { field: "credential", value: "MSc Honours" },
};

function skillsRow(name: string, sortOrder: number, status: Status, group = "Languages") {
  return { name, group, sortOrder, status, updatedAt: 1 };
}

const skillsValidCreate = { name: "Rustacean", group: "Systems Langs" };

export const skillsHarness: AdminHarness = {
  table: "skills",
  list: (t, status) => t.query(api.skills.adminList, status ? { status } : {}),
  published: (t) => t.query(api.skills.listPublished, {}),
  create: (t, fields) =>
    t.mutation(api.skills.adminCreate, {
      ...skillsValidCreate,
      ...fields,
    } as typeof skillsValidCreate),
  update: (t, id, fields) =>
    t.mutation(api.skills.adminUpdate, { id: id as Id<"skills">, ...fields }),
  setStatus: (t, id, status) =>
    t.mutation(api.skills.adminSetStatus, { id: id as Id<"skills">, status }),
  move: (t, id, direction) =>
    t.mutation(api.skills.adminMove, { id: id as Id<"skills">, direction }),
  remove: (t, id, confirmDelete) =>
    t.mutation(api.skills.adminRemove, { id: id as Id<"skills">, confirmDelete }),
  seed: (t, options) =>
    t.run((ctx) =>
      ctx.db.insert("skills", {
        ...skillsRow("Seed", 0, "draft", skillsValidCreate.group),
        ...options,
      }),
    ),
  validCreate: skillsValidCreate,
  invalidCreates: [
    ["a missing name", { name: " " }, "name"],
    ["an over-length name", { name: "x".repeat(101) }, "name"],
    ["a missing group", { group: "" }, "group"],
    ["an over-length group", { group: "x".repeat(101) }, "group"],
  ],
  invalidUpdates: [
    ["an emptied group", { group: "  " }, "group"],
    ["an over-length name", { name: "x".repeat(101) }, "name"],
  ],
  update1: { field: "name", value: "Zig" },
};

function certificationsRow(name: string, sortOrder: number, status: Status) {
  return { name, issuer: "Cloud Vendor", sortOrder, status, updatedAt: 1 };
}

const certificationsValidCreate = {
  name: "Cloud Practitioner",
  issuer: "Test Vendor",
  issuedDate: "2023-03-01",
  expiresDate: "2026-03-01",
  credentialUrl: "https://verify.example.com/private-id",
};

export const certificationsHarness: AdminHarness = {
  table: "certifications",
  list: (t, status) => t.query(api.certifications.adminList, status ? { status } : {}),
  published: (t) => t.query(api.certifications.listPublished, {}),
  create: (t, fields) =>
    t.mutation(api.certifications.adminCreate, {
      ...certificationsValidCreate,
      ...fields,
    } as typeof certificationsValidCreate),
  update: (t, id, fields) =>
    t.mutation(api.certifications.adminUpdate, { id: id as Id<"certifications">, ...fields }),
  setStatus: (t, id, status) =>
    t.mutation(api.certifications.adminSetStatus, { id: id as Id<"certifications">, status }),
  move: (t, id, direction) =>
    t.mutation(api.certifications.adminMove, { id: id as Id<"certifications">, direction }),
  remove: (t, id, confirmDelete) =>
    t.mutation(api.certifications.adminRemove, {
      id: id as Id<"certifications">,
      confirmDelete,
    }),
  seed: (t, options) =>
    t.run((ctx) =>
      ctx.db.insert("certifications", { ...certificationsRow("Seed", 0, "draft"), ...options }),
    ),
  validCreate: certificationsValidCreate,
  invalidCreates: [
    ["a missing name", { name: "" }, "name"],
    ["an over-length issuer", { issuer: "x".repeat(161) }, "issuer"],
    ["an impossible issue date", { issuedDate: "2023-02-30" }, "issuedDate"],
    ["an expiry before the issue date", { expiresDate: "2023-02-28" }, "expiresDate"],
    [
      "a non-https credential URL",
      { credentialUrl: "http://verify.example.com/x" },
      "credentialUrl",
    ],
    ["a non-web credential URL", { credentialUrl: "javascript:alert(1)" }, "credentialUrl"],
    ["an unparseable credential URL", { credentialUrl: "not a url" }, "credentialUrl"],
  ],
  invalidUpdates: [
    ["an expiry before the stored issue date", { expiresDate: "2023-02" }, "expiresDate"],
    ["an issue date after the stored expiry", { issuedDate: "2027-01" }, "expiresDate"],
    ["an insecure credential URL", { credentialUrl: "http://example.com" }, "credentialUrl"],
  ],
  update1: { field: "issuer", value: "Renamed Vendor" },
};
