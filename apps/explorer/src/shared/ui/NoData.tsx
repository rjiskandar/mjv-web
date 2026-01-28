export function NoData({
  title = "No data",
  detail = "No data found."
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <div style={{ padding: 16, textAlign: "center" }}>
      <img
        src="/assets/no-data-illustration.png"
        alt="No data"
        style={{ width: 180, maxWidth: "100%", opacity: 0.9 }}
      />
      <div style={{ marginTop: 10, fontWeight: 700 }}>{title}</div>
      <div style={{ marginTop: 4, color: "var(--grey-text)" }}>{detail}</div>
    </div>
  );
}
