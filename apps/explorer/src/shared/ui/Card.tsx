import { PropsWithChildren } from "react";

export function Card({ children }: PropsWithChildren) {
  return (
    <div
      style={{
        border: "1px solid var(--border-color)",
        borderRadius: 12,
        padding: 14,
        background: "var(--card-bg)"
      }}
    >
      {children}
    </div>
  );
}
