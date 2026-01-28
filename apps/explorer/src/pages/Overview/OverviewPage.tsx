import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useChain } from "../../features/chain/ChainContext";
import { useLatestBlocks } from "../../features/explorer/queries";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { useLanguage } from "../../app/providers/LanguageProvider";
import {
  formatDateTime,
  formatNumber,
  formatTimeAgo,
  formatTokenAmount
} from "../../shared/lib/format";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";

export function OverviewPage() {
  const { chainId = "" } = useParams();
  const { chain, chains, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const [txs, setTxs] = useState<unknown[]>([]);
  const [validators, setValidators] = useState<unknown[]>([]);
  const [supply, setSupply] = useState<{ amount: string; denom: string } | null>(null);
  const [inflation, setInflation] = useState<string | null>(null);
  const [bonded, setBonded] = useState<string | null>(null);
  const [loadingExtra, setLoadingExtra] = useState(false);
  const [extraError, setExtraError] = useState<string | null>(null);
  const [heroColor, setHeroColor] = useState<string | null>(null);
  const [priceMap, setPriceMap] = useState<Record<string, { price: number; change: number }>>({});

  const apiBases = useMemo(() => {
    const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
    return Array.from(new Set(bases));
  }, [chain.selectedApi, chain.api]);

  const blocks = useLatestBlocks(apiBases, 10, {
    refetchInterval: 5000,
    onSwitch: (base) => setApi(chain.chain_id, base)
  });

  useEffect(() => {
    if (chainId && chainId !== chain.chain_id) setChainId(chainId);
  }, [chainId, chain.chain_id, setChainId]);

  useEffect(() => {
    let alive = true;
    const fetchJson = async (path: string) =>
      getJsonWithFallback(buildApiTargets(apiBases, path), (base) =>
        setApi(chain.chain_id, base)
      );

    setLoadingExtra(true);
    setExtraError(null);

    Promise.allSettled([
      fetchJson("/cosmos/tx/v1beta1/txs?pagination.limit=5&pagination.reverse=true"),
      fetchJson("/cosmos/staking/v1beta1/validators?pagination.limit=5"),
      fetchJson(`/cosmos/bank/v1beta1/supply/by_denom?denom=${chain.stakingDenom}`),
      fetchJson("/cosmos/bank/v1beta1/supply?pagination.limit=100"),
      fetchJson("/cosmos/mint/v1beta1/inflation"),
      fetchJson("/cosmos/staking/v1beta1/pool")
    ])
      .then((results) => {
        if (!alive) return;
        const [txsRes, valRes, supplyByDenomRes, supplyRes, inflationRes, poolRes] = results;

        setTxs(txsRes.status === "fulfilled" ? txsRes.value?.tx_responses ?? [] : []);
        setValidators(valRes.status === "fulfilled" ? valRes.value?.validators ?? [] : []);
        if (supplyByDenomRes.status === "fulfilled") {
          const s = supplyByDenomRes.value?.amount;
          setSupply(s?.amount && s?.denom ? { amount: s.amount, denom: s.denom } : null);
        } else if (supplyRes.status === "fulfilled") {
          const list = supplyRes.value?.supply ?? [];
          const stakeDenom = chain.stakingDenom;
          const knownBases = new Set(chain.assets.map((a) => a.base));
          const match =
            list.find((s: any) => s?.denom === stakeDenom) ??
            list.find((s: any) => knownBases.has(s?.denom));
          setSupply(match?.amount && match?.denom ? { amount: match.amount, denom: match.denom } : null);
        } else {
          setSupply(null);
        }
        setInflation(inflationRes.status === "fulfilled" ? inflationRes.value?.inflation ?? null : null);
        setBonded(poolRes.status === "fulfilled" ? poolRes.value?.pool?.bonded_tokens ?? null : null);
      })
      .catch((err) => {
        if (!alive) return;
        setExtraError((err as Error)?.message ?? "Failed to load chain data");
      })
      .finally(() => {
        if (!alive) return;
        setLoadingExtra(false);
      });

    return () => {
      alive = false;
    };
  }, [apiBases, chain.chain_id, chain.stakingDenom, setApi]);

  useEffect(() => {
    let alive = true;
    const ids = Array.from(
      new Set(
        chains
          .flatMap((c) => c.assets.map((a) => a.coingecko_id))
          .filter((id): id is string => Boolean(id && id !== "unknown"))
      )
    );
    if (!ids.length) {
      setPriceMap({});
      return;
    }
    const url = `https://api.coingecko.com/api/v3/simple/price?include_24hr_change=true&vs_currencies=usd&ids=${encodeURIComponent(
      ids.join(",")
    )}`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        if (!alive) return;
        const map: Record<string, { price: number; change: number }> = {};
        ids.forEach((id) => {
          const entry = data?.[id];
          if (typeof entry?.usd === "number") {
            map[id] = {
              price: entry.usd,
              change: typeof entry?.usd_24h_change === "number" ? entry.usd_24h_change : 0
            };
          }
        });
        setPriceMap(map);
      })
      .catch(() => {
        if (!alive) return;
        setPriceMap({});
      });
    return () => {
      alive = false;
    };
  }, [chains]);

  useEffect(() => {
    let alive = true;
    const src = chain.logo;
    if (!src) {
      setHeroColor(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        let r = 0,
          g = 0,
          b = 0,
          count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 200) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (!count) return;
        const avg = `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(
          b / count
        )})`;
        if (alive) setHeroColor(avg);
      } catch {
        if (alive) setHeroColor(null);
      }
    };
    img.onerror = () => {
      if (alive) setHeroColor(null);
    };

    return () => {
      alive = false;
    };
  }, [chain.logo]);

  const formattedInflation = useMemo(() => {
    if (!inflation) return null;
    const n = Number(inflation);
    if (Number.isNaN(n)) return inflation;
    return `${(n * 100).toFixed(2)}%`;
  }, [inflation]);

  const latestBlock = blocks.data?.[0];
  const latestTimeLabel = formatTimeAgo(latestBlock?.time, lang);
  const latestTimeExact = formatDateTime(latestBlock?.time, lang);
  const supplyLabel = supply
    ? formatTokenAmount(supply.amount, supply.denom, chain.assets, lang, {
        maximumFractionDigits: 1
      })
    : "-";
  const bondedLabel = formatTokenAmount(bonded, chain.stakingDenom, chain.assets, lang, {
    compact: true
  });
  const coingeckoId = chain.assets[0]?.coingecko_id;
  const priceEntry = coingeckoId ? priceMap[coingeckoId] : undefined;
  const priceLabel =
    priceEntry?.price !== undefined ? `${formatNumber(priceEntry.price, lang, 6)} USD` : "-";
  const priceDelta =
    priceEntry?.price !== undefined
      ? `${priceEntry.change >= 0 ? "+" : ""}${priceEntry.change.toFixed(2)}%`
      : "";

  return (
    <div className="container stack-16">
      <div
        className="hero-card stack-12"
        style={
          heroColor
            ? ({
                ["--hero-card-mid" as string]: heroColor,
                ["--hero-card-start" as string]: `color-mix(in srgb, ${heroColor} 75%, var(--page-bg))`,
                ["--hero-card-end" as string]: `color-mix(in srgb, ${heroColor} 65%, var(--dark-text))`
              } as React.CSSProperties)
            : undefined
        }
      >
        <div className="row-between">
          <div className="row" style={{ gap: 12 }}>
            {chain.logo ? (
                <img
                  src={chain.logo}
                  alt={chain.pretty_name}
                  style={{ width: 40, height: 40, borderRadius: 10, objectFit: "cover" }}
                />
              ) : null}
              <div className="stack-4">
                <div className="text-lg text-strong">{chain.pretty_name}</div>
                <div className="text-sm text-muted">{chain.chain_id}</div>
              </div>
            </div>
            <div
              className={`pill ${
                chain.network_type === "mainnet" ? "pill--mainnet" : "pill--testnet"
              }`}
            >
              {chain.network_type}
            </div>
          </div>

          <div className="grid grid-cols-1 grid-cols-2 grid-cols-3 gap-16">
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Latest Block</div>
              <div className="stat-value">{latestBlock?.height ?? "-"}</div>
            </div>
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Block Time</div>
              <div className="stat-value">{latestTimeLabel}</div>
              <div className="text-xs text-muted">{latestTimeExact}</div>
            </div>
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Inflation</div>
              <div className="stat-value">{formattedInflation ?? "-"}</div>
            </div>
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Price</div>
              <div className="stat-value">{priceLabel}</div>
              {priceDelta ? <div className="text-xs text-muted">{priceDelta}</div> : null}
            </div>
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Supply</div>
              <div className="stat-value">{supplyLabel}</div>
            </div>
            <div className="stat-card stack-4">
              <div className="text-xs text-muted">Bonded Tokens</div>
              <div className="stat-value">{bondedLabel}</div>
            </div>
          </div>
        </div>

        {loadingExtra ? <Loading /> : null}
        {extraError ? <ErrorState title="Failed to load chain stats" detail={extraError} /> : null}

        <div className="grid grid-cols-1 grid-cols-2 gap-16">
          <Card className="stack-12">
            <div style={{ fontSize: 18, fontWeight: 800 }}>Latest Blocks</div>
            {blocks.data?.length ? (
              <ul className="list">
                {blocks.data.map((b) => (
                  <li key={b.height} className="list-item">
                    <Link to={`/${chain.chain_id}/block/${b.height}`}>Block #{b.height}</Link>
                    <span className="list-meta" title={formatDateTime(b.time, lang)}>
                      {formatTimeAgo(b.time, lang)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : blocks.isLoading ? null : (
              <NoData />
            )}
          </Card>

          <Card className="stack-12">
            <div style={{ fontSize: 18, fontWeight: 800 }}>Latest Transactions</div>
            {txs.length ? (
              <ul className="list">
                {txs.map((tx: any) => (
                  <li key={tx.txhash} className="list-item">
                    <Link to={`/${chain.chain_id}/tx/${tx.txhash}`}>
                      {tx.txhash}
                    </Link>
                    <span className="list-meta" title={formatDateTime(tx.timestamp, lang)}>
                      {formatTimeAgo(tx.timestamp, lang)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <NoData />
            )}
          </Card>
        </div>

        <Card className="stack-12">
          <div style={{ fontSize: 18, fontWeight: 800 }}>Top Validators</div>
          {validators.length ? (
            <ul className="list">
              {validators.map((v: any) => (
                <li key={v.operator_address} className="list-item">
                  <div className="stack-2">
                    <span>{v.description?.moniker ?? v.operator_address}</span>
                    <span className="text-xs text-muted">{v.operator_address}</span>
                  </div>
                  <div className="row" style={{ gap: 12 }}>
                    <div className="stack-2" style={{ textAlign: "right" }}>
                      <span className="text-xs text-muted">Voting Power</span>
                      <span className="text-sm text-strong">
                        {formatTokenAmount(v.tokens, chain.stakingDenom, chain.assets, lang, {
                          compact: true
                        })}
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
              ))}
            </ul>
          ) : (
            <NoData />
          )}
        </Card>
    </div>
  );
}
