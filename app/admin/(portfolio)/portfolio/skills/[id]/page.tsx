"use client";

import { EntryEditPage } from "@/components/admin/portfolio/entry-form-page";
import { skillConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function EditSkillPage() {
  return <EntryEditPage config={skillConfig} api={api.skills} />;
}
