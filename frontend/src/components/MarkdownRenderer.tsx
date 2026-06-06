import type { ReactNode } from "react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/** Minimal safe markdown renderer for agent responses. */
export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  return (
    <div className={`space-y-4 text-body-md ${className}`}>
      {renderBlocks(content)}
    </div>
  );
}

function renderBlocks(markdown: string): ReactNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let paragraph: string[] = [];
  let key = 0;

  const nextKey = () => key++;
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(" ").trim();
    if (text) {
      nodes.push(
        <p key={nextKey()} className="leading-7">
          {renderInline(text, `p-${key}`)}
        </p>
      );
    }
    paragraph = [];
  };

  function consumeCodeBlock(startIndex: number) {
    const language = lines[startIndex].trim().slice(3).trim();
    const codeLines: string[] = [];
    let i = startIndex + 1;
    while (i < lines.length && !lines[i].trim().startsWith("```")) {
      codeLines.push(lines[i]);
      i++;
    }
    nodes.push(
      <pre
        key={nextKey()}
        className="overflow-x-auto rounded-xl bg-[var(--color-surface-container-lowest)] p-4 text-code-sm text-[var(--color-on-surface)]"
      >
        <code data-language={language || undefined}>{codeLines.join("\n")}</code>
      </pre>
    );
    return i;
  }

  function consumeHeading(trimmed: string, match: RegExpExecArray) {
    const level = match[1].length;
    const text = match[2].trim();
    const classes =
      level === 1
        ? "text-headline-md"
        : level === 2
          ? "text-title-lg text-[var(--color-primary)]"
          : "text-base font-semibold text-[var(--color-on-surface)]";
    const children = renderInline(text, `h-${key}`);
    
    if (level === 1) nodes.push(<h2 key={nextKey()} className={`${classes} pt-1`}>{children}</h2>);
    else if (level === 2) nodes.push(<h3 key={nextKey()} className={`${classes} pt-1`}>{children}</h3>);
    else nodes.push(<h4 key={nextKey()} className={`${classes} pt-1`}>{children}</h4>);
  }

  function consumeBlockquote(startIndex: number) {
    const quoteLines = [lines[startIndex].trim().replace(/^>\s?/, "")];
    let i = startIndex;
    while (i + 1 < lines.length && lines[i + 1].trim().startsWith("> ")) {
      i++;
      quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
    }
    nodes.push(
      <blockquote
        key={nextKey()}
        className="border-l-2 border-[var(--color-secondary)] pl-4 text-[var(--color-on-surface-variant)]"
      >
        {renderInline(quoteLines.join(" "), `q-${key}`)}
      </blockquote>
    );
    return i;
  }

  function consumeList(startIndex: number, orderedList: boolean) {
    const items: string[] = [];
    let i = startIndex;
    while (i < lines.length) {
      const current = lines[i].trim();
      const match = orderedList
        ? /^\d+\.\s+(.+)$/.exec(current)
        : /^[-*+]\s+(.+)$/.exec(current);
      if (!match) {
        i--;
        break;
      }
      items.push(match[1]);
      i++;
    }
    const ListTag = orderedList ? "ol" : "ul";
    nodes.push(
      <ListTag
        key={nextKey()}
        className={`space-y-2 pl-5 ${orderedList ? "list-decimal" : "list-disc"}`}
      >
        {items.map((item, itemIndex) => (
          <li key={itemIndex}>{renderInline(item, `li-${key}-${itemIndex}`)}</li>
        ))}
      </ListTag>
    );
    return i;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    if (trimmed.startsWith("```")) {
      flushParagraph();
      i = consumeCodeBlock(i);
      continue;
    }

    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      consumeHeading(trimmed, heading);
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      flushParagraph();
      nodes.push(<hr key={nextKey()} className="border-[var(--color-outline-variant)]" />);
      continue;
    }

    if (trimmed.startsWith("> ")) {
      flushParagraph();
      i = consumeBlockquote(i);
      continue;
    }

    const unordered = /^[-*+]\s+(.+)$/.exec(trimmed);
    const ordered = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (unordered || ordered) {
      flushParagraph();
      i = consumeList(i, Boolean(ordered));
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();
  return nodes;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const pattern =
    /(`[^`]+`|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\*[^*\n]+?\*|_[^_\n]+?_|~~[^~\n]+?~~|\[[^\]\n]+\]\([^)]+\))/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let partIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIndex++}`;
    if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[var(--color-surface-container-lowest)] px-1.5 py-0.5 text-code-sm text-[var(--color-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") || token.startsWith("__")) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (token.startsWith("*") || token.startsWith("_")) {
      nodes.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    } else if (token.startsWith("~~")) {
      nodes.push(<s key={key}>{renderInline(token.slice(2, -2), key)}</s>);
    } else {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link) {
        const href = sanitizeHref(link[2].trim());
        nodes.push(
          <a
            key={key}
            href={href}
            className="text-[var(--color-primary)] underline underline-offset-4"
            rel="noreferrer"
            target={href.startsWith("http") ? "_blank" : undefined}
          >
            {renderInline(link[1], key)}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function sanitizeHref(href: string): string {
  return /^(https?:|mailto:|\/|#)/i.test(href) ? href : "#";
}
