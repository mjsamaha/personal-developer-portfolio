"use client";

import { EntryListPage } from "@/components/admin/portfolio/entry-list-page";
import { certificationConfig } from "@/components/admin/portfolio/entry-configs";
import { api } from "@/convex/_generated/api";

export default function CertificationsListPage() {
  return <EntryListPage config={certificationConfig} api={api.certifications} />;
}
