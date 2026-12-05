"use client";

import { EntryCreatePage } from "@/components/admin/portfolio/entry-form-page";
import { skillConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function NewSkillPage() {
  return <EntryCreatePage config={skillConfig} api={api.skills} />;
}
