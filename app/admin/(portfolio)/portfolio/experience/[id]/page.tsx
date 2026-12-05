"use client";

import { EntryEditPage } from "@/components/admin/portfolio/entry-form-page";
import { experienceConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function EditExperiencePage() {
  return <EntryEditPage config={experienceConfig} api={api.experiences} />;
}
