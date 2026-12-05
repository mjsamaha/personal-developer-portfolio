import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { EntryStatus } from "@/components/admin/portfolio/form-utils";

const LABELS: Record<EntryStatus, string> = {
  draft: "Draft",
  review: "Review",
  published: "Published",
  archived: "Archived",
};

// Colors follow Design System 9.3; the text label means status never relies on color alone.
export function StatusBadge({ status, className }: { status: EntryStatus; className?: string }) {
  switch (status) {
    case "published":
      return (
        <Badge variant="success" className={className}>
          {LABELS.published}
        </Badge>
      );
    case "review":
      return (
        <Badge variant="warning" className={className}>
          {LABELS.review}
        </Badge>
      );
    case "archived":
      return (
        <Badge
          variant="outline"
          className={cn("bg-transparent text-muted-foreground/70", className)}
        >
          {LABELS.archived}
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className={cn("bg-popover text-muted-foreground", className)}>
          {LABELS.draft}
        </Badge>
      );
  }
}
