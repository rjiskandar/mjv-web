import { useParams } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { useChain } from "../../features/chain/ChainContext";
import { useTxByHash } from "../../features/explorer/queries";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { useLanguage } from "../../app/providers/LanguageProvider";
import { formatDateTime, formatTimeAgo } from "../../shared/lib/format";

export function TxDetailsPage() {
  const { chainId = "", hash = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const apiBases = useMemo(() => {
    const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
    return Array.from(new Set(bases));
  }, [chain.selectedApi, chain.api]);
  const q = useTxByHash(apiBases, hash, {
    onSwitch: (base) => setApi(chain.chain_id, base)
  });

  useEffect(() => {
    if (chainId && chainId !== chain.chain_id) setChainId(chainId);
  }, [chainId, chain.chain_id, setChainId]);

  const info = useMemo(() => {
    if (!q.data) return null;
    const tx = (q.data as any).tx;
    const res = (q.data as any).tx_response;
    return {
      height: res?.height,
      timestamp: res?.timestamp,
      code: res?.code,
      gasWanted: res?.gas_wanted,
      gasUsed: res?.gas_used,
      memo: tx?.body?.memo,
      messages: tx?.body?.messages ?? []
    };
  }, [q.data]);

  return (
    <div className="stack-16">
      <div className="card stack-8">
        <div className="text-sm text-muted">Transaction</div>
        <div className="text-lg text-strong" style={{ wordBreak: "break-all" }}>
          {hash}
        </div>
        <div className="text-sm text-muted">Chain: {chain.chain_id}</div>
      </div>

      {q.isLoading ? <Loading /> : null}
      {q.isError ? (
        <ErrorState title="Failed to load tx" detail={(q.error as Error)?.message ?? "Unknown"} />
      ) : null}

      {info ? (
        <div className="grid grid-cols-1 grid-cols-2 gap-16">
          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Overview</div>
            <div className="stack-8" style={{ marginTop: 12 }}>
              <div className="row-between">
                <span className="text-sm text-muted">Height</span>
                <span className="text-sm text-strong">{info.height ?? "-"}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Timestamp</span>
                <span className="stack-2" style={{ textAlign: "right" }}>
                  <span className="text-sm text-strong">{formatTimeAgo(info.timestamp, lang)}</span>
                  <span className="text-xs text-muted">{formatDateTime(info.timestamp, lang)}</span>
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Code</span>
                <span className="text-sm text-strong">{info.code ?? 0}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Gas Wanted</span>
                <span className="text-sm text-strong">{info.gasWanted ?? "-"}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Gas Used</span>
                <span className="text-sm text-strong">{info.gasUsed ?? "-"}</span>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>More Info</div>
            <div className="stack-8" style={{ marginTop: 12 }}>
              <div className="text-sm text-muted">Memo</div>
              <div className="text-sm">{info.memo || "-"}</div>
              <div className="text-sm text-muted" style={{ marginTop: 8 }}>
                Messages
              </div>
              <pre style={{ padding: 12, background: "var(--light-bg)", overflow: "auto" }}>
                {JSON.stringify(info.messages, null, 2)}
              </pre>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
