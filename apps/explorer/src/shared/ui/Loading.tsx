export function Loading({ label = "Loading..." }: { label?: string }) {
  return <div style={{ padding: 12, color: "var(--grey-text)", textAlign: 'center' }}>{label}</div>;
}
