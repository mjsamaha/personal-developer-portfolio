"use client";

import { EntryListPage } from "@/components/admin/portfolio/entry-list-page";
import { experienceConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function ExperienceListPage() {
  return <EntryListPage config={experienceConfig} api={api.experiences} />;
}
