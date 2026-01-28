import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function TransactionsPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [txs, setTxs] = useState<unknown[]>([]);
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
      buildApiTargets(apiBases, "/cosmos/tx/v1beta1/txs?pagination.limit=25&pagination.reverse=true"),
      (base) => setApi(chain.chain_id, base)
    )
      .then((data) => {
        if (!alive) return;
        setTxs(data?.tx_responses ?? []);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load transactions");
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
      <div style={{ fontSize: 18, fontWeight: 800 }}>Transactions</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Latest 25 transactions</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load transactions" detail={error} /> : null}

      {txs.length ? (
        <ul style={{ marginTop: 12, paddingLeft: 18 }}>
          {(txs as any[]).map((tx) => (
            <li key={tx.txhash} style={{ marginBottom: 6 }}>
              <Link to={`/${chain.chain_id}/tx/${tx.txhash}`}>{tx.txhash}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <NoData />
      )}
    </Card>
  );
}
