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
