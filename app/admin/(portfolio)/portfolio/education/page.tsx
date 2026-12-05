"use client";

import { EntryListPage } from "@/components/admin/portfolio/entry-list-page";
import { educationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function EducationListPage() {
  return <EntryListPage config={educationConfig} api={api.education} />;
}
