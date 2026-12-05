"use client";

import { EntryCreatePage } from "@/components/admin/portfolio/entry-form-page";
import { experienceConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function NewExperiencePage() {
  return <EntryCreatePage config={experienceConfig} api={api.experiences} />;
}
