"use client";

import { EntryCreatePage } from "@/components/admin/portfolio/entry-form-page";
import { certificationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function NewCertificationPage() {
  return <EntryCreatePage config={certificationConfig} api={api.certifications} />;
}
