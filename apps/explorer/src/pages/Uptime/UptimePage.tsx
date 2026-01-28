import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function UptimePage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [infos, setInfos] = useState<unknown[]>([]);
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
      buildApiTargets(apiBases, "/cosmos/slashing/v1beta1/signing_infos?pagination.limit=25"),
      (base) => setApi(chain.chain_id, base)
    )
      .then((data) => {
        if (!alive) return;
        setInfos(data?.info ?? data?.signing_infos ?? []);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load signing infos");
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
      <div style={{ fontSize: 18, fontWeight: 800 }}>Uptime</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Signing infos (sample)</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load uptime" detail={error} /> : null}

      {infos.length ? (
        <ul style={{ marginTop: 12, paddingLeft: 18 }}>
          {(infos as any[]).map((i) => (
            <li key={i.address ?? i.cons_address} style={{ marginBottom: 6 }}>
              {i.address ?? i.cons_address} — missed: {i.missed_blocks_counter ?? "-"}
            </li>
          ))}
        </ul>
      ) : (
        <NoData />
      )}
    </Card>
  );
}
