import { type PropsWithChildren, useEffect, useState } from "react";
import { ChainProvider } from "@cosmos-kit/react";
import { wallets as keplrExtensionWallets } from "@cosmos-kit/keplr-extension";
import { wallets as leapExtensionWallets } from "@cosmos-kit/leap-extension";
import { wallets as lumenWallets } from "../../wallets/lumen";
import type { Chain, AssetList } from "@chain-registry/types";
import { Loading } from "../../shared/ui/Loading";
import { ErrorState } from "../../shared/ui/ErrorState";

type ChainJson = {
  chain_name?: string;
  chain_id: string;
  pretty_name?: string;
  bech32_prefix: string;
  network_type?: string;
  slip44?: number;
  rpc?: Array<{ address: string; provider?: string }>;
  api?: Array<{ address: string; provider?: string }>;
  fees?: unknown;
  staking?: unknown;
  assets?: Array<{
    base?: string;
    symbol?: string;
    display?: string;
    exponent?: string | number;
    logo?: string;
    coingecko_id?: string;
  }>;
};

type Manifest = { chains: Array<{ file: string }> };

function normalizeChainName(name: string) {
  return name.replace(/-(mainnet|testnet)$/i, "");
}

function toChain(json: ChainJson): Chain {
  const raw = json.chain_name ?? json.chain_id;
  const chainName = normalizeChainName(raw);
  return {
    chain_name: chainName,
    chain_id: json.chain_id,
    pretty_name: json.pretty_name ?? chainName,
    bech32_prefix: json.bech32_prefix,
    slip44: json.slip44 ?? 118,
    network_type: json.network_type ?? "mainnet",
    apis: {
      rpc: (json.rpc ?? []).map((r) => ({ address: r.address, provider: r.provider })),
      rest: (json.api ?? []).map((r) => ({ address: r.address, provider: r.provider }))
    },
    fees: json.fees,
    staking: json.staking
  } as Chain;
}

function toAssetList(json: ChainJson): AssetList {
  const raw = json.chain_name ?? json.chain_id;
  const chainName = normalizeChainName(raw);
  const assets = (json.assets ?? []).map((asset) => {
    const base = asset.base ?? "";
    const symbol = asset.symbol ?? asset.display ?? base;
    const display = asset.display ?? asset.symbol ?? base;
    const exponent = Number(asset.exponent ?? 0);
    const denomUnits = [
      { denom: base, exponent: 0 },
      { denom: display, exponent }
    ];
    return {
      base,
      name: symbol,
      symbol,
      display,
      denom_units: denomUnits,
      logo_URIs: asset.logo ? { png: asset.logo, svg: asset.logo } : undefined,
      coingecko_id: asset.coingecko_id,
      type_asset: "sdk.coin"
    };
  });
  return { chain_name: chainName, assets };
}

export function WalletProvider({ children }: PropsWithChildren) {
  const [chains, setChains] = useState<Chain[] | null>(null);
  const [assetLists, setAssetLists] = useState<AssetList[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const res = await fetch("/chains/manifest.json");
      if (!res.ok) throw new Error("Failed to load chains manifest");
      const manifest = (await res.json()) as Manifest;
      const list = await Promise.all(
        manifest.chains.map(async (entry) => {
          const r = await fetch(entry.file);
          if (!r.ok) throw new Error(`Failed to load chain file: ${entry.file}`);
          return (await r.json()) as ChainJson;
        })
      );
      if (!alive) return;
      setChains(list.map(toChain));
      setAssetLists(list.map(toAssetList));
    };
    load().catch((err) => {
      if (!alive) return;
      setError((err as Error).message ?? "Failed to load chains");
    });
    return () => {
      alive = false;
    };
  }, []);

  if (error) {
    return (
      <div style={{ padding: 16 }}>
        <ErrorState title="Wallet init failed" detail={error} />
      </div>
    );
  }

  if (!chains || !assetLists) {
    return <Loading label="Loading wallets..." />;
  }

  const wallets = [...keplrExtensionWallets, ...leapExtensionWallets, ...lumenWallets];

  return (
    <ChainProvider
      chains={chains}
      assetLists={assetLists}
      wallets={wallets}
      throwErrors={false}
    >
      {children}
    </ChainProvider>
  );
}
