import type { ReactNode } from "react";

interface LtrProps {
  children: ReactNode;
  className?: string;
}

export function Ltr({ children, className }: LtrProps) {
  return (
    <span
      dir="ltr"
      className={`inline-block [unicode-bidi:isolate] ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

export function BidiText({ children, className }: LtrProps) {
  return <Ltr className={className}>{children}</Ltr>;
}

const LATIN_RUN_RE =
  /(?:\b\d+(?:st|nd|rd|th)?\s+)?[A-Za-z][A-Za-z0-9'’&:+/–—-]*(?:(?:\.\s+|\s+|,\s*)[A-Za-z0-9][A-Za-z0-9'’&:+/–—-]*)*(?:[.!?](?=\s*\((?:19|20)\d{2}\))|!)?(?:\s*\((?:19|20)\d{2}\))?/g;

export function BidiProse({
  text,
  dir,
}: {
  text: string;
  dir: "rtl" | "ltr";
}) {
  if (dir === "ltr" || !text) {
    return <>{text}</>;
  }

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  LATIN_RUN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = LATIN_RUN_RE.exec(text)) !== null) {
    const start = match.index;
    const rawMatch = match[0];
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }
    nodes.push(
      <bdi key={start} dir="ltr">
        {rawMatch}
      </bdi>
    );
    lastIndex = start + rawMatch.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}
