"use client";

import { EntryListPage } from "@/components/admin/portfolio/entry-list-page";
import { skillConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function SkillsListPage() {
  return <EntryListPage config={skillConfig} api={api.skills} />;
}
