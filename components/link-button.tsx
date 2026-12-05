import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";

type LinkButtonProps = Omit<ComponentProps<"a">, "children"> & {
  children: ReactNode;
  size?: "default" | "sm" | "lg";
  icon?: LucideIcon;
  iconPosition?: "start" | "end";
  // Tints the button to mark the current choice; callers must also convey it in text or an icon.
  selected?: boolean;
};

// The site's standard text button: a real anchor in the ghost style with an optional muted icon.
// Without an href it renders a span with the same look, for placeholders that are not links yet.
export function LinkButton({
  children,
  size = "default",
  icon: Icon,
  iconPosition = "end",
  selected = false,
  className,
  href,
  ...props
}: LinkButtonProps) {
  const classes = cn(
    buttonVariants({ variant: "ghost", size }),
    selected && "bg-muted text-foreground",
    className,
  );
  const icon = Icon ? (
    <Icon
      data-icon={`inline-${iconPosition}`}
      aria-hidden="true"
      className="text-muted-foreground"
    />
  ) : null;
  const content = (
    <>
      {iconPosition === "start" ? icon : null}
      {children}
      {iconPosition === "end" ? icon : null}
    </>
  );

  if (href === undefined) {
    return <span className={classes}>{content}</span>;
  }
  return (
    <a href={href} className={classes} {...props}>
      {content}
    </a>
  );
}
