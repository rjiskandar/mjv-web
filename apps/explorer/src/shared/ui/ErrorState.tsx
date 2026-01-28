export function ErrorState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div style={{ padding: 12, border: "1px solid #f3c", borderRadius: 12 }}>
      <div style={{ fontWeight: 700 }}>{title}</div>
      {detail ? <div style={{ marginTop: 6, color: "var(--grey-text)" }}>{detail}</div> : null}
    </div>
  );
}
