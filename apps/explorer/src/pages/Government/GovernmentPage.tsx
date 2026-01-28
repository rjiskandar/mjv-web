import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function GovernmentPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [proposals, setProposals] = useState<unknown[]>([]);
  const [params, setParams] = useState<unknown>(null);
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
    Promise.allSettled([
      getJsonWithFallback(
        buildApiTargets(apiBases, "/cosmos/gov/v1beta1/proposals?pagination.limit=10"),
        (base) => setApi(chain.chain_id, base)
      ),
      getJsonWithFallback(buildApiTargets(apiBases, "/cosmos/gov/v1beta1/params"), (base) =>
        setApi(chain.chain_id, base)
      )
    ])
      .then(([p, paramsRes]) => {
        if (!alive) return;
        setProposals(p.status === "fulfilled" ? p.value?.proposals ?? [] : []);
        setParams(paramsRes.status === "fulfilled" ? paramsRes.value : null);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load governance");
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
      <div style={{ fontSize: 18, fontWeight: 800 }}>Government</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Proposals & governance params</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load governance" detail={error} /> : null}

      <div className="grid grid-cols-1 grid-cols-2 gap-16" style={{ marginTop: 12 }}>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Latest Proposals</div>
          {proposals.length ? (
            <ul style={{ paddingLeft: 18 }}>
              {(proposals as any[]).map((p) => (
                <li key={p.id} style={{ marginBottom: 6 }}>
                  #{p.id} — {p.title ?? p.metadata ?? "Untitled"}
                </li>
              ))}
            </ul>
          ) : (
            <NoData />
          )}
        </div>
        <pre style={{ padding: 12, background: "var(--light-bg)", overflow: "auto" }}>
          {JSON.stringify(params, null, 2)}
        </pre>
      </div>
    </Card>
  );
}
