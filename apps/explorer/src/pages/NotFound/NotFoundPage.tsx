import { Link } from "react-router-dom";
import { Card } from "../../shared/ui/Card";

export function NotFoundPage() {
  return (
    <Card>
      <div style={{ fontSize: 18, fontWeight: 800 }}>404</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Page not found.</div>
      <div style={{ marginTop: 12 }}>
        <Link to="/">Back to Home</Link>
      </div>
    </Card>
  );
}
