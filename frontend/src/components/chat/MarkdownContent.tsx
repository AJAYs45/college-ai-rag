import { Check, Copy } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { cn } from '@/utils/cn';

/** Flattens children back to text so a code block can be copied verbatim. */
function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join('');
  if (typeof node === 'object' && 'props' in node) {
    return nodeToText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

function CodeBlock({ children, language }: { children: ReactNode; language?: string }) {
  const { copy, isCopied } = useCopyToClipboard();
  const source = nodeToText(children);

  return (
    <div className="group/code relative my-4 overflow-hidden rounded-xl border border-line bg-canvas/80">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-2">
        <span className="t-mono text-[11px] uppercase tracking-wide text-ink-faint">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={() => void copy(source)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success-500" aria-hidden /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden /> Copy
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto px-4 py-3.5">
        <code className="t-mono text-[12.5px] leading-relaxed text-ink">{children}</code>
      </pre>
    </div>
  );
}

const COMPONENTS: Components = {
  p: ({ children }) => (
    <p className="mb-3 text-[14.5px] leading-[1.75] last:mb-0">{children}</p>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="font-medium text-brand-500 underline decoration-brand-500/40 underline-offset-2 transition-colors hover:decoration-brand-500"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="mb-3 ml-1 list-inside list-disc space-y-1.5 text-[14.5px] leading-[1.7] marker:text-brand-500/70">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 ml-1 list-inside list-decimal space-y-1.5 text-[14.5px] leading-[1.7] marker:text-brand-500/70">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  h1: ({ children }) => (
    <h3 className="mb-2 mt-5 font-display text-[16px] font-bold first:mt-0">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h3 className="mb-2 mt-5 font-display text-[15.5px] font-bold first:mt-0">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mb-2 mt-4 font-display text-[14.5px] font-semibold first:mt-0">
      {children}
    </h4>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-brand-500/50 bg-brand-500/[0.04] py-1.5 pl-4 pr-3 text-[14px] italic text-ink-muted">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-line" />,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-[13.5px]">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-elevated">{children}</thead>,
  th: ({ children }) => (
    <th className="border-b border-line px-3.5 py-2.5 text-left font-semibold text-ink">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-line/60 px-3.5 py-2.5 align-top">{children}</td>
  ),
  code: ({ className, children, ...rest }) => {
    /*
     * react-markdown v9 dropped the `inline` prop, so fenced blocks are
     * identified by the `language-*` class the parser attaches. Anything
     * without one is treated as inline code.
     */
    const match = /language-(\w+)/.exec(className ?? '');
    if (!match) {
      return (
        <code
          className="t-mono rounded-md bg-brand-500/[0.1] px-1.5 py-0.5 text-[0.86em] text-brand-600 dark:text-brand-300"
          {...rest}
        >
          {children}
        </code>
      );
    }
    return <CodeBlock language={match[1]}>{children}</CodeBlock>;
  },
  // `pre` is handled inside CodeBlock; unwrap it so the markup isn't nested twice.
  pre: ({ children }) => <>{children}</>,
};

export interface MarkdownContentProps {
  content: string;
  className?: string;
}

/** Renders assistant answers. GFM is on for tables, strikethrough and task lists. */
export const MarkdownContent = memo(function MarkdownContent({
  content,
  className,
}: MarkdownContentProps) {
  return (
    <div className={cn('text-ink-muted', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {content}
      </ReactMarkdown>
    </div>
  );
});
