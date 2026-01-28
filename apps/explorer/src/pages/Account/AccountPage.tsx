import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function AccountPage() {
  const { chainId = "", address = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const [account, setAccount] = useState<unknown>(null);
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
    Promise.allSettled([
      getJsonWithFallback(
        buildApiTargets(apiBases, `/cosmos/auth/v1beta1/accounts/${address}`),
        (base) => setApi(chain.chain_id, base)
      ),
      getJsonWithFallback(
        buildApiTargets(
          apiBases,
          `/cosmos/tx/v1beta1/txs?events=message.sender='${address}'&pagination.limit=10&pagination.reverse=true`
        ),
        (base) => setApi(chain.chain_id, base)
      )
    ])
      .then(([accRes, txRes]) => {
        if (!alive) return;
        setAccount(accRes.status === "fulfilled" ? accRes.value?.account ?? null : null);
        setTxs(txRes.status === "fulfilled" ? txRes.value?.tx_responses ?? [] : []);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load account");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [apiBases, chain.chain_id, address, setApi]);

  return (
    <div className="stack-16">
      <div className="card stack-8">
        <div className="text-sm text-muted">Address</div>
        <div className="text-lg text-strong" style={{ wordBreak: "break-all" }}>
          {address}
        </div>
      </div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load account" detail={error} /> : null}

      <div className="grid grid-cols-1 grid-cols-2 gap-16">
        <Card>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Overview</div>
          <pre style={{ marginTop: 12, overflow: "auto", padding: 12, background: "var(--light-bg)" }}>
            {JSON.stringify(account, null, 2)}
          </pre>
        </Card>
        <Card>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Latest Transactions</div>
          {txs.length ? (
            <ul style={{ marginTop: 12, paddingLeft: 18 }}>
              {(txs as any[]).map((tx) => (
                <li key={tx.txhash} style={{ marginBottom: 6 }}>
                  {tx.txhash}
                </li>
              ))}
            </ul>
          ) : (
            <NoData />
          )}
        </Card>
      </div>
    </div>
  );
}
