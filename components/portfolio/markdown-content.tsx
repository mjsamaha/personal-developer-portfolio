import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownContentProps = {
  content: string;
  className?: string;
  // "reading" caps line length (about 68ch) and uses the reading body size from the design system.
  variant?: "default" | "reading";
};

// Preflight strips list and heading styles, so the basics are restored here.
const BASE_STYLES = [
  "flex flex-col gap-4",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-[#86bdf7]",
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

export function MarkdownContent({ content, className, variant = "default" }: MarkdownContentProps) {
  const classes = [BASE_STYLES, VARIANT_STYLES[variant], className].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, title, children }) => (
            <a href={href} title={title} rel="noopener noreferrer" referrerPolicy="no-referrer">
              {children}
            </a>
          ),
          img: () => null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
