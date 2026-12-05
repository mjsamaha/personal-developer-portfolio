"use client";

import { EntryEditPage } from "@/components/admin/portfolio/entry-form-page";
import { educationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function EditEducationPage() {
  return <EntryEditPage config={educationConfig} api={api.education} />;
}
