import { useParams } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { useChain } from "../../features/chain/ChainContext";
import { useBlockByHeight } from "../../features/explorer/queries";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { useLanguage } from "../../app/providers/LanguageProvider";
import { formatDateTime, formatTimeAgo } from "../../shared/lib/format";

export function BlockDetailsPage() {
  const { chainId = "", height = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const apiBases = useMemo(() => {
    const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
    return Array.from(new Set(bases));
  }, [chain.selectedApi, chain.api]);
  const q = useBlockByHeight(apiBases, height, {
    onSwitch: (base) => setApi(chain.chain_id, base)
  });

  useEffect(() => {
    if (chainId && chainId !== chain.chain_id) setChainId(chainId);
  }, [chainId, chain.chain_id, setChainId]);

  const info = useMemo(() => {
    if (!q.data) return null;
    const b = (q.data as any).block;
    return {
      height: b?.header?.height,
      time: b?.header?.time,
      chainId: b?.header?.chain_id,
      proposer: b?.header?.proposer_address,
      txs: b?.data?.txs ?? []
    };
  }, [q.data]);

  return (
    <div className="stack-16">
      <div className="card stack-8">
        <div className="text-sm text-muted">Block</div>
        <div className="text-lg text-strong">#{height}</div>
        <div className="text-sm text-muted">Chain: {chain.chain_id}</div>
      </div>

      {q.isLoading ? <Loading /> : null}
      {q.isError ? (
        <ErrorState title="Failed to load block" detail={(q.error as Error)?.message ?? "Unknown"} />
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
                <span className="text-sm text-muted">Time</span>
                <span className="stack-2" style={{ textAlign: "right" }}>
                  <span className="text-sm text-strong">{formatTimeAgo(info.time, lang)}</span>
                  <span className="text-xs text-muted">{formatDateTime(info.time, lang)}</span>
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Chain ID</span>
                <span className="text-sm text-strong">{info.chainId ?? "-"}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Proposer</span>
                <span className="text-sm text-strong" style={{ wordBreak: "break-all" }}>
                  {info.proposer ?? "-"}
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Transactions</div>
            <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Raw tx list (base64)</div>
            <pre style={{ marginTop: 12, overflow: "auto", padding: 12, background: "var(--light-bg)" }}>
              {JSON.stringify(info.txs, null, 2)}
            </pre>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
