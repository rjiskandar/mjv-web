import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";
import { Link } from "react-router-dom";
import { formatNumber, formatTokenAmount } from "../../shared/lib/format";
import { useLanguage } from "../../app/providers/LanguageProvider";

export function ValidatorsPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const [validators, setValidators] = useState<unknown[]>([]);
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
      buildApiTargets(apiBases, "/cosmos/staking/v1beta1/validators?pagination.limit=50"),
      (base) => setApi(chain.chain_id, base)
    )
      .then((data) => {
        if (!alive) return;
        setValidators(data?.validators ?? []);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load validators");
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
      <div style={{ fontSize: 18, fontWeight: 800 }}>Validators</div>
      <div style={{ marginTop: 6, color: "var(--grey-text)" }}>Top validators</div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load validators" detail={error} /> : null}

      {validators.length ? (
        <ul className="list" style={{ marginTop: 12 }}>
          {(validators as any[]).map((v) => {
            const rate = Number(v.commission?.commission_rates?.rate ?? 0);
            return (
              <li key={v.operator_address} className="list-item">
                <div className="stack-2">
                  <Link to={`/${chain.chain_id}/validator/${v.operator_address}`}>
                    {v.description?.moniker ?? v.operator_address}
                  </Link>
                  <span className="text-xs text-muted">{v.operator_address}</span>
                </div>
                <div className="row" style={{ gap: 16 }}>
                  <div className="stack-2" style={{ textAlign: "right" }}>
                    <span className="text-xs text-muted">Voting Power</span>
                    <span className="text-sm text-strong">
                      {formatTokenAmount(v.tokens, chain.stakingDenom, chain.assets, lang, {
                        compact: true
                      })}
                    </span>
                  </div>
                  <div className="stack-2" style={{ textAlign: "right", minWidth: 86 }}>
                    <span className="text-xs text-muted">Commission</span>
                    <span className="text-sm text-strong">
                      {formatNumber(rate * 100, lang, 2)}%
                    </span>
                  </div>
                  <span
                    className={`pill ${
                      v.status === "BOND_STATUS_BONDED" ? "pill--mainnet" : "pill--testnet"
                    }`}
                  >
                    {v.status === "BOND_STATUS_BONDED" ? "Bonded" : "Unbonded"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <NoData />
      )}
    </Card>
  );
}
