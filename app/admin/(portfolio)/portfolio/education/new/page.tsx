"use client";

import { EntryCreatePage } from "@/components/admin/portfolio/entry-form-page";
import { educationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function NewEducationPage() {
  return <EntryCreatePage config={educationConfig} api={api.education} />;
}
