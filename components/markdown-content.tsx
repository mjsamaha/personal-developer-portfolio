import { createElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownContentProps = {
  content: string;
  className?: string;
  // "reading" caps line length (about 68ch) and uses the reading body size from the design system.
  variant?: "default" | "reading";
  // Public pages already have one h1, so authored headings drop one level (h1 becomes h2) while
  // keeping their size. Off by default so the admin preview is unchanged.
  demoteHeadings?: boolean;
};

// Preflight strips list and heading styles, so the basics are restored here.
const BASE_STYLES = [
  "flex flex-col gap-4",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-highlight",
  "[&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mt-1",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
  "[&_code]:rounded [&_code]:bg-popover [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border [&_pre]:bg-card [&_pre]:p-3",
].join(" ");

const VARIANT_STYLES = {
  default: "leading-[1.6]",
  reading: "max-w-[68ch] text-[1.0625rem] leading-[1.65]",
} as const;

// Preflight resets heading sizes, so each demoted heading carries the size of the level it replaces.
function demotedHeading(tag: "h2" | "h3" | "h4" | "h5" | "h6", className: string) {
  return function DemotedHeading({ children }: { children?: ReactNode }) {
    return createElement(tag, { className }, children);
  };
}

const DEMOTED_HEADINGS: Components = {
  h1: demotedHeading("h2", "text-2xl font-semibold"),
  h2: demotedHeading("h3", "text-xl font-semibold"),
  h3: demotedHeading("h4", "text-lg font-semibold"),
  h4: demotedHeading("h5", "font-semibold"),
  h5: demotedHeading("h6", "font-semibold"),
  h6: demotedHeading("h6", "font-semibold"),
};

export function MarkdownContent({
  content,
  className,
  variant = "default",
  demoteHeadings = false,
}: MarkdownContentProps) {
  const classes = [BASE_STYLES, VARIANT_STYLES[variant], className].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          ...(demoteHeadings ? DEMOTED_HEADINGS : {}),
          a: ({ href, title, children }) => (
            <a href={href} title={title} rel="noopener noreferrer" referrerPolicy="no-referrer">
              {children}
            </a>
          ),
          // Inline images are never rendered; screenshots and diagrams come from media attachments.
          img: () => null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
