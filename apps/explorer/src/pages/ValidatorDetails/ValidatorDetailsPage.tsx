import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";
import { formatNumber, formatTokenAmount } from "../../shared/lib/format";
import { useLanguage } from "../../app/providers/LanguageProvider";

export function ValidatorDetailsPage() {
  const { chainId = "", operator = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const [validator, setValidator] = useState<any | null>(null);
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
    if (!operator) return;
    setLoading(true);
    setError(null);
    getJsonWithFallback(
      buildApiTargets(apiBases, `/cosmos/staking/v1beta1/validators/${operator}`),
      (base) => setApi(chain.chain_id, base)
    )
      .then((data) => {
        if (!alive) return;
        setValidator(data?.validator ?? null);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load validator");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [apiBases, chain.chain_id, operator, setApi]);

  const rate = Number(validator?.commission?.commission_rates?.rate ?? 0);
  const maxRate = Number(validator?.commission?.commission_rates?.max_rate ?? 0);
  const maxChange = Number(validator?.commission?.commission_rates?.max_change_rate ?? 0);

  return (
    <div className="stack-16">
      <div className="card stack-8">
        <div className="text-sm text-muted">Validator</div>
        <div className="text-lg text-strong">{validator?.description?.moniker ?? operator}</div>
        <div className="text-sm text-muted" style={{ wordBreak: "break-all" }}>
          {operator}
        </div>
      </div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load validator" detail={error} /> : null}

      {validator ? (
        <div className="grid grid-cols-1 grid-cols-2 gap-16">
          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Overview</div>
            <div className="stack-8" style={{ marginTop: 12 }}>
              <div className="row-between">
                <span className="text-sm text-muted">Status</span>
                <span className="text-sm text-strong">
                  {validator.status === "BOND_STATUS_BONDED" ? "Bonded" : "Unbonded"}
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Voting Power</span>
                <span className="text-sm text-strong">
                  {formatTokenAmount(validator.tokens, chain.stakingDenom, chain.assets, lang, {
                    compact: true
                  })}
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Delegator Shares</span>
                <span className="text-sm text-strong">
                  {formatNumber(Number(validator.delegator_shares ?? 0), lang, 2)}
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Min Self Delegation</span>
                <span className="text-sm text-strong">{validator.min_self_delegation ?? "-"}</span>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Commission</div>
            <div className="stack-8" style={{ marginTop: 12 }}>
              <div className="row-between">
                <span className="text-sm text-muted">Rate</span>
                <span className="text-sm text-strong">
                  {formatNumber(rate * 100, lang, 2)}%
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Max Rate</span>
                <span className="text-sm text-strong">
                  {formatNumber(maxRate * 100, lang, 2)}%
                </span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Max Change</span>
                <span className="text-sm text-strong">
                  {formatNumber(maxChange * 100, lang, 2)}%
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Profile</div>
            <div className="stack-8" style={{ marginTop: 12 }}>
              <div className="row-between">
                <span className="text-sm text-muted">Identity</span>
                <span className="text-sm text-strong">{validator.description?.identity ?? "-"}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Website</span>
                <span className="text-sm text-strong">{validator.description?.website ?? "-"}</span>
              </div>
              <div className="row-between">
                <span className="text-sm text-muted">Security Contact</span>
                <span className="text-sm text-strong">
                  {validator.description?.security_contact ?? "-"}
                </span>
              </div>
              <div className="text-sm text-muted">Details</div>
              <div className="text-sm">{validator.description?.details ?? "-"}</div>
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Raw</div>
            <pre style={{ marginTop: 12, overflow: "auto", padding: 12, background: "var(--light-bg)" }}>
              {JSON.stringify(validator, null, 2)}
            </pre>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
