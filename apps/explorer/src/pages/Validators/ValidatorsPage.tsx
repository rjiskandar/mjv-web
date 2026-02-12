import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { Card } from "../../shared/ui/Card";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { NoData } from "../../shared/ui/NoData";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";
import { Link } from "react-router-dom";
import { formatNumber, formatTokenAmount, shortHash } from "../../shared/lib/format";
import { useLanguage } from "../../app/providers/LanguageProvider";

export function ValidatorsPage() {
  const { chainId = "" } = useParams();
  const { chain, setChainId, setApi } = useChain();
  const { lang } = useLanguage();
  const [validators, setValidators] = useState<unknown[]>([]);
  const [query, setQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("validators.search") ?? "";
  });
  const [avatarMap, setAvatarMap] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem("validators.avatars");
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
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
    if (typeof window === "undefined") return;
    localStorage.setItem("validators.search", query);
  }, [query]);

  useEffect(() => {
    let alive = true;
    const identities = Array.from(
      new Set(
        (validators as any[])
          .map((v) => String(v.description?.identity ?? "").trim())
          .filter((id) => id.length >= 8)
      )
    );
    const missing = identities.filter((id) => !avatarMap[id]);
    if (!missing.length) return () => {};

    const fetchAvatars = async () => {
      for (const id of missing) {
        try {
          const res = await fetch(
            `https://keybase.io/_/api/1.0/user/lookup.json?key_suffix=${encodeURIComponent(
              id
            )}&fields=pictures`
          );
          if (!res.ok) continue;
          const data = await res.json();
          const picture = data?.them?.[0]?.pictures?.primary?.url;
          if (picture && alive) {
            setAvatarMap((prev) => ({ ...prev, [id]: picture }));
          }
        } catch {
          // ignore
        }
      }
    };

    fetchAvatars();
    return () => {
      alive = false;
    };
  }, [validators, avatarMap]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("validators.avatars", JSON.stringify(avatarMap));
    } catch {
      // ignore storage errors
    }
  }, [avatarMap]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    const fetchAll = async () => {
      const all: any[] = [];
      let nextKey: string | null = null;
      do {
        const qs = new URLSearchParams({
          "pagination.limit": "200",
          "pagination.reverse": "false"
        });
        if (nextKey) qs.set("pagination.key", nextKey);
        const data = await getJsonWithFallback(
          buildApiTargets(apiBases, `/cosmos/staking/v1beta1/validators?${qs.toString()}`),
          (base) => setApi(chain.chain_id, base)
        );
        const list = data?.validators ?? [];
        all.push(...list);
        nextKey = data?.pagination?.next_key ?? null;
      } while (nextKey);
      return all;
    };

    fetchAll()
      .then((list) => {
        if (!alive) return;
        const sorted = [...list].sort((a, b) => Number(b?.tokens ?? 0) - Number(a?.tokens ?? 0));
        setValidators(sorted);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return validators as any[];
    return (validators as any[]).filter((v) =>
      String(v.description?.moniker ?? "").toLowerCase().includes(q)
    );
  }, [validators, query]);

  return (
    <Card>
      <div className="row-between">
        <div style={{ fontSize: 18, fontWeight: 800 }}>Validators</div>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input"
            placeholder="Search moniker"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 260 }}
          />
          {query ? (
            <button className="btn btn-ghost btn-sm" onClick={() => setQuery("")}>
              ×
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <Loading /> : null}
      {error ? <ErrorState title="Failed to load validators" detail={error} /> : null}

      {validators.length ? (
        <div className="table" style={{ marginTop: 12 }}>
          <div className="table-row table-head">
            <div className="table-cell">#</div>
            <div className="table-cell">Validator</div>
            <div className="table-cell">Commission</div>
            <div className="table-cell">Stake</div>
            <div className="table-cell">Status</div>
            <div className="table-cell table-actions">Actions</div>
          </div>
          {filtered.length ? (
            filtered.map((v, index) => {
              const rate = Number(v.commission?.commission_rates?.rate ?? 0);
            const rawMoniker = String(v.description?.moniker ?? "").trim();
            const identity = String(v.description?.identity ?? "").trim();
            const useAddress =
              !rawMoniker ||
              rawMoniker.length <= 2 ||
              rawMoniker.toLowerCase() === String(v.operator_address ?? "").toLowerCase();
            const label = useAddress ? shortHash(String(v.operator_address ?? ""), 6, 6) : rawMoniker;
            const fallbackText =
              (useAddress ? String(v.operator_address ?? "") : rawMoniker)
                .replace(/[^A-Za-z0-9]/g, "")
                .slice(0, 2)
                .toUpperCase() || "VA";
            return (
              <div key={v.operator_address} className="table-row">
                <div className="table-cell">{index + 1}</div>
                <div className="table-cell">
                  <div className="row" style={{ gap: 10 }}>
                    <div className="validator-avatar">
                      {identity && avatarMap[identity] ? (
                        <img src={avatarMap[identity]} alt={identity} />
                      ) : null}
                      <span>{fallbackText}</span>
                    </div>
                    <div className="stack-2">
                      <Link to={`/${chain.chain_id}/validator/${v.operator_address}`}>
                        {label}
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="table-cell">
                  {formatNumber(rate * 100, lang, 2)}%
                </div>
                <div className="table-cell">
                  <div className="stack-2">
                    <span className="text-sm text-strong">
                      {formatTokenAmount(v.tokens, chain.stakingDenom, chain.assets, lang, {
                        compact: true
                      })}
                    </span>
                  </div>
                </div>
                <div className="table-cell">
                  <span
                    className={`pill pill--sm ${
                      v.status === "BOND_STATUS_BONDED" ? "pill--mainnet" : "pill--testnet"
                    }`}
                  >
                    {v.status === "BOND_STATUS_BONDED" ? "Bonded" : "Unbonded"}
                  </span>
                </div>
                <div className="table-cell table-actions">
                  <button className="btn btn-outline btn-sm">Delegate</button>
                </div>
                </div>
              );
            })
          ) : (
            <div className="table-row">
              <div className="table-cell">No validators found.</div>
            </div>
          )}
        </div>
      ) : (
        <NoData />
      )}
    </Card>
  );
}
