import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { loadChains } from "../../config/chains";
import type { ChainConfig } from "../../config/chains";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";

type ChainState = {
  chain: ChainConfig;
  chains: ChainConfig[];
  setChainId: (id: string) => void;
  setRpc: (id: string, rpc: string) => void;
  setApi: (id: string, api: string) => void;
};

const ChainCtx = createContext<ChainState | null>(null);

const LS_KEY = "explorer.chainId";
const LS_RPC = "explorer.rpc";
const LS_API = "explorer.api";

export function ChainProvider({ children }: PropsWithChildren) {
  const [chains, setChains] = useState<ChainConfig[] | null>(null);
  const [chain, setChain] = useState<ChainConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadChains()
      .then((list) => {
        if (!alive) return;
        const saved = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
        const rpcMap = typeof window !== "undefined" ? localStorage.getItem(LS_RPC) : null;
        const apiMap = typeof window !== "undefined" ? localStorage.getItem(LS_API) : null;
        const rpcPrefs = rpcMap ? (JSON.parse(rpcMap) as Record<string, string>) : {};
        const apiPrefs = apiMap ? (JSON.parse(apiMap) as Record<string, string>) : {};

        const hydrated = list.map((c) => ({
          ...c,
          selectedRpc: rpcPrefs[c.chain_id] ?? c.selectedRpc,
          selectedApi: apiPrefs[c.chain_id] ?? c.selectedApi
        }));

        setChains(hydrated);
        const initial = hydrated.find((c) => c.chain_id === saved) ?? hydrated[0];
        setChain(initial ?? null);
      })
      .catch((err) => {
        if (!alive) return;
        setError((err as Error)?.message ?? "Failed to load chains");
      });

    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<ChainState | null>(() => {
    if (!chains || !chain) return null;
    return {
      chain,
      chains,
      setChainId: (id: string) => {
        const next = chains.find((c) => c.chain_id === id);
        if (!next) return;
        setChain(next);
        localStorage.setItem(LS_KEY, next.chain_id);
      },
      setRpc: (id: string, rpc: string) => {
        setChains((prev) =>
          prev
            ? prev.map((c) => (c.chain_id === id ? { ...c, selectedRpc: rpc } : c))
            : prev
        );
        setChain((prev) => (prev && prev.chain_id === id ? { ...prev, selectedRpc: rpc } : prev));
        const map = JSON.parse(localStorage.getItem(LS_RPC) ?? "{}");
        map[id] = rpc;
        localStorage.setItem(LS_RPC, JSON.stringify(map));
      },
      setApi: (id: string, api: string) => {
        setChains((prev) =>
          prev
            ? prev.map((c) => (c.chain_id === id ? { ...c, selectedApi: api } : c))
            : prev
        );
        setChain((prev) => (prev && prev.chain_id === id ? { ...prev, selectedApi: api } : prev));
        const map = JSON.parse(localStorage.getItem(LS_API) ?? "{}");
        map[id] = api;
        localStorage.setItem(LS_API, JSON.stringify(map));
      }
    };
  }, [chain, chains]);

  if (error) {
    return (
      <div style={{ padding: 16 }}>
        <ErrorState title="Failed to load chains" detail={error} />
      </div>
    );
  }

  if (!value) return <Loading label="Loading chains..." />;

  return <ChainCtx.Provider value={value}>{children}</ChainCtx.Provider>;
}

export function useChain() {
  const ctx = useContext(ChainCtx);
  if (!ctx) throw new Error("useChain must be used within ChainProvider");
  return ctx;
}
