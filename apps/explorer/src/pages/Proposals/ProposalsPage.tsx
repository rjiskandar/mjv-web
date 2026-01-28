import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function ProposalsPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [proposals, setProposals] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const apiBases = useMemo(() => {
    const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
    return Array.from(new Set(bases));
  }, [chain.selectedApi, chain.api]);

  useEffect(() => {
    if (chainId && chainId !== chain.chain_id) setChainId(chainId);
  }, [chainId, chain.chain_id, setChainId]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    getJsonWithFallback(
      buildApiTargets(apiBases, "/cosmos/gov/v1beta1/proposals?pagination.limit=25"),
      (base) => setApi(chain.chain_id, base)
    )
      .then((data) => {
        if (!alive) return;
        setProposals(data?.proposals ?? []);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load proposals");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [apiBases, chain.chain_id, setApi]);

  return (
    <Card>
      <div style={{ fontSize: 18, fontWeight: 800 }}>Proposals</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Latest proposals</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load proposals" detail={error} /> : null}

      {proposals.length ? (
        <ul style={{ marginTop: 12, paddingLeft: 18 }}>
          {(proposals as any[]).map((p) => (
            <li key={p.id} style={{ marginBottom: 6 }}>
              #{p.id} — {p.title ?? p.metadata ?? "Untitled"}
            </li>
          ))}
        </ul>
      ) : (
        <NoData />
      )}
    </Card>
  );
}
