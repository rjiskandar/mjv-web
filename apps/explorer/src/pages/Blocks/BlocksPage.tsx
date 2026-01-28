import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { useChain } from "../../features/chain/ChainContext";
import { useLatestBlocks } from "../../features/explorer/queries";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { useLanguage } from "../../app/providers/LanguageProvider";
import { formatDateTime, formatTimeAgo } from "../../shared/lib/format";

export function BlocksPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const apiBases = useMemo(() => {
    const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
    return Array.from(new Set(bases));
  }, [chain.selectedApi, chain.api]);
  const blocks = useLatestBlocks(apiBases, 50, {
    refetchInterval: 5000,
    onSwitch: (base) => setApi(chain.chain_id, base)
  });

  useEffect(() => {
    if (chainId && chainId !== chain.chain_id) setChainId(chainId);
  }, [chainId, chain.chain_id, setChainId]);

  return (
    <Card>
      <div style={{ fontSize: 18, fontWeight: 800 }}>Blocks</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Latest 50 blocks</div>

      {blocks.isLoading ? <Loading /> : null}
      {blocks.isError ? (
        <ErrorState
          title="Failed to load blocks"
          detail={(blocks.error as Error)?.message ?? "Unknown error"}
        />
      ) : null}

      {blocks.data ? (
        <ul style={{ marginTop: 12, paddingLeft: 18 }}>
          {blocks.data.map((b) => (
            <li key={b.height} style={{ marginBottom: 6 }}>
              <Link to={`/${chain.chain_id}/block/${b.height}`}>Block #{b.height}</Link> —{" "}
              <span className="stack-2" style={{ color: "var(--grey-text)" }}>
                <span>{formatTimeAgo(b.time, lang)}</span>
                <span className="text-xs text-muted">{formatDateTime(b.time, lang)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
