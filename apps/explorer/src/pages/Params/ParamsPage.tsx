import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function ParamsPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [staking, setStaking] = useState<unknown>(null);
  const [gov, setGov] = useState<unknown>(null);
  const [mint, setMint] = useState<unknown>(null);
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
      getJsonWithFallback(buildApiTargets(apiBases, "/cosmos/staking/v1beta1/params"), (base) =>
        setApi(chain.chain_id, base)
      ),
      getJsonWithFallback(buildApiTargets(apiBases, "/cosmos/gov/v1beta1/params"), (base) =>
        setApi(chain.chain_id, base)
      ),
      getJsonWithFallback(buildApiTargets(apiBases, "/cosmos/mint/v1beta1/params"), (base) =>
        setApi(chain.chain_id, base)
      )
    ])
      .then(([s, g, m]) => {
        if (!alive) return;
        setStaking(s.status === "fulfilled" ? s.value : null);
        setGov(g.status === "fulfilled" ? g.value : null);
        setMint(m.status === "fulfilled" ? m.value : null);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load params");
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
      <div style={{ fontSize: 18, fontWeight: 800 }}>Params</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Staking / Governance / Mint</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load params" detail={error} /> : null}

      <div className="grid grid-cols-1 grid-cols-2 gap-16" style={{ marginTop: 12 }}>
        <pre style={{ padding: 12, background: "var(--light-bg)", overflow: "auto" }}>
          {JSON.stringify(staking, null, 2)}
        </pre>
        <pre style={{ padding: 12, background: "var(--light-bg)", overflow: "auto" }}>
          {JSON.stringify(gov, null, 2)}
        </pre>
        <pre style={{ padding: 12, background: "var(--light-bg)", overflow: "auto" }}>
          {JSON.stringify(mint, null, 2)}
        </pre>
      </div>
    </Card>
  );
}
