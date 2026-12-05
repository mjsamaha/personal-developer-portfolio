import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ContentStatus = "draft" | "review" | "published" | "archived";

const LABELS: Record<ContentStatus, string> = {
  draft: "Draft",
  review: "Review",
  published: "Published",
  archived: "Archived",
};

// Colors follow Design System 9.3; the text label means status never relies on color alone.
export function StatusBadge({ status, className }: { status: ContentStatus; className?: string }) {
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
