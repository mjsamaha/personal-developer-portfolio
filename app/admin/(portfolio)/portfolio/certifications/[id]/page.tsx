"use client";

import { EntryEditPage } from "@/components/admin/portfolio/entry-form-page";
import { certificationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function EditCertificationPage() {
  return <EntryEditPage config={certificationConfig} api={api.certifications} />;
}
