import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkEmoji from 'remark-emoji'

// Renders a short piece of text (like a bio) with inline Markdown only:
// links, **bold**, *italic*, ~~strike~~, `code` and :emoji: shortcodes.
// Block elements are flattened into the surrounding text and raw HTML is
// never rendered.
const ALLOWED = ['p', 'a', 'strong', 'em', 'del', 'code', 'br']

export function InlineMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkEmoji]}
      allowedElements={ALLOWED}
      unwrapDisallowed
      components={{
        p: ({ children }) => <>{children}</>,
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground/60"
          >
            {children}
          </a>
        ),
        code: ({ children }) => (
          <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.9em]">{children}</code>
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  )
}
