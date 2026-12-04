import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function EntryList({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col gap-4">{children}</ul>;
}

type EntryCardProps = {
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  children?: ReactNode;
};

// One shared card for experience, education, certification and skill-group entries.
export function EntryCard({ title, subtitle, meta, children }: EntryCardProps) {
  return (
    <Card className="min-w-0 [--card-spacing:--spacing(6)]">
      <CardHeader>
        <CardTitle
          role="heading"
          aria-level={3}
          className="text-xl leading-[1.35] font-semibold [overflow-wrap:anywhere]"
        >
          {title}
        </CardTitle>
        {subtitle ? <CardDescription className="text-base">{subtitle}</CardDescription> : null}
        {meta ? (
          <CardAction className="flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground tabular-nums">
            {meta}
          </CardAction>
        ) : null}
      </CardHeader>
      {children ? <CardContent className="flex flex-col gap-4">{children}</CardContent> : null}
    </Card>
  );
}
