import { useEffect, useState, useMemo } from "react";
import { useChain as useCosmosChain } from "@cosmos-kit/react";
import { useChain } from "../chain/ChainContext";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";
import { buildApiTargets, getJsonWithFallback } from "../../shared/api/http";
import { formatTokenAmount } from "../../shared/lib/format";
import { useLanguage } from "../../app/providers/LanguageProvider";

export function WalletProfile() {
    const { chain, setApi } = useChain();
    const { address, isWalletConnected } = useCosmosChain(chain.chain_name);
    const { lang } = useLanguage();

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [balances, setBalances] = useState<any[]>([]);
    const [delegations, setDelegations] = useState<any[]>([]);
    const [rewards, setRewards] = useState<any[]>([]);

    const apiBases = useMemo(() => {
        const bases = [chain.selectedApi, ...chain.api.map((a) => a.address)];
        return Array.from(new Set(bases));
    }, [chain.selectedApi, chain.api]);

    useEffect(() => {
        if (!isWalletConnected || !address) {
            setBalances([]);
            setDelegations([]);
            setRewards([]);
            return;
        }

        let alive = true;
        const fetchJson = async (path: string) =>
            getJsonWithFallback(buildApiTargets(apiBases, path), (base) =>
                setApi(chain.chain_id, base)
            );

        setIsLoading(true);
        setError(null);

        Promise.allSettled([
            fetchJson(`/cosmos/bank/v1beta1/balances/${address}?pagination.limit=100`),
            fetchJson(`/cosmos/staking/v1beta1/delegations/${address}?pagination.limit=100`),
            fetchJson(`/cosmos/distribution/v1beta1/delegators/${address}/rewards`)
        ])
            .then((results) => {
                if (!alive) return;
                const [balRes, delRes, rewRes] = results;

                if (balRes.status === "fulfilled") {
                    setBalances(balRes.value?.balances ?? []);
                }
                if (delRes.status === "fulfilled") {
                    setDelegations(delRes.value?.delegation_responses ?? []);
                }
                if (rewRes.status === "fulfilled") {
                    setRewards(rewRes.value?.total ?? []);
                }
            })
            .catch((err) => {
                if (!alive) return;
                console.error("Failed to fetch wallet data", err);
                setError("Failed to load wallet data");
            })
            .finally(() => {
                if (!alive) return;
                setIsLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [address, isWalletConnected, apiBases, chain.chain_id, setApi]);

    if (!isWalletConnected || !address) return null;

    // Calculate totals
    const stakingDenom = chain.stakingDenom;

    // Available Balance
    const available = balances.find(b => b.denom === stakingDenom)?.amount || "0";

    // Total Staked
    const totalStaked = delegations.reduce((acc, curr) => {
        return acc + BigInt(curr.balance?.amount || 0);
    }, BigInt(0)).toString();

    // Total Rewards
    const totalRewards = rewards.find(r => r.denom === stakingDenom)?.amount || "0";
    // Remove decimals from rewards if present (often returns float string)
    const cleanRewards = totalRewards.split('.')[0];

    const availableLabel = formatTokenAmount(available, stakingDenom, chain.assets, lang, { maximumFractionDigits: 6 });
    const stakedLabel = formatTokenAmount(totalStaked, stakingDenom, chain.assets, lang, { maximumFractionDigits: 6 });
    const rewardsLabel = formatTokenAmount(cleanRewards, stakingDenom, chain.assets, lang, { maximumFractionDigits: 6 });

    return (
        <div className="hero-card stack-8" style={{ background: "var(--surface-color)", border: "1px solid var(--border-color)", padding: 20, borderRadius: 12 }}>
            <div className="row-between">
                <div className="text-lg text-strong">My Wallet</div>
                <div className="text-xs text-muted font-mono bg-surface-2 px-2 py-1 rounded">{address}</div>
            </div>

            {isLoading ? (
                <div style={{ padding: 20 }}><Loading /></div>
            ) : error ? (
                <ErrorState title="Error" detail={error} />
            ) : (
                <div className="grid grid-cols-1 grid-cols-3 gap-16 mt-4">
                    <div className="stack-4">
                        <div className="text-xs text-muted uppercase tracking-wider">Available</div>
                        <div className="text-xl font-bold text-primary">{availableLabel}</div>
                    </div>
                    <div className="stack-4">
                        <div className="text-xs text-muted uppercase tracking-wider">Staked</div>
                        <div className="text-xl font-bold">{stakedLabel}</div>
                    </div>
                    <div className="stack-4">
                        <div className="text-xs text-muted uppercase tracking-wider">Rewards</div>
                        <div className="text-xl font-bold text-green-500">{rewardsLabel}</div>
                    </div>
                </div>
            )}
        </div>
    );
}
