export type ChainEndpoint = {
  address: string;
  provider?: string;
};

export type ChainAsset = {
  base: string;
  symbol: string;
  display?: string;
  exponent: number;
  logo?: string;
  coingecko_id?: string;
};

export type ChainConfig = {
  chain_name: string;
  chain_id: string;
  pretty_name: string;
  bech32_prefix: string;
  network_type: string;
  logo?: string;
  theme_color?: string;
  assets: ChainAsset[];
  stakingDenom: string;
  feeDenom?: string;
  rpc: ChainEndpoint[];
  api: ChainEndpoint[];
  selectedRpc: string;
  selectedApi: string;
};

type ManifestEntry = {
  chain_id: string;
  pretty_name: string;
  file: string;
};

type Manifest = {
  chains: ManifestEntry[];
};

type ChainFile = {
  chain_name?: string;
  chain_id: string;
  pretty_name: string;
  bech32_prefix: string;
  network_type: string;
  logo?: string;
  theme_color?: string;
  fees?: {
    fee_tokens?: Array<{ denom?: string }>;
  };
  staking?: {
    staking_tokens?: Array<{ denom?: string }>;
  };
  assets?: Array<{
    base?: string;
    symbol?: string;
    display?: string;
    exponent?: string | number;
    logo?: string;
    coingecko_id?: string;
  }>;
  rpc: ChainEndpoint[];
  api: ChainEndpoint[];
};

const isNonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function assertManifest(data: unknown): Manifest {
  if (!data || typeof data !== "object") throw new Error("Invalid chains manifest");
  const maybe = data as Manifest;
  if (!Array.isArray(maybe.chains)) throw new Error("Invalid chains manifest");
  maybe.chains.forEach((c) => {
    if (!isNonEmpty(c.chain_id)) throw new Error("Invalid manifest: chain_id");
    if (!isNonEmpty(c.pretty_name)) throw new Error("Invalid manifest: pretty_name");
    if (!isNonEmpty(c.file)) throw new Error("Invalid manifest: file");
  });
  return maybe;
}

function assertChainFile(data: unknown): ChainFile {
  if (!data || typeof data !== "object") throw new Error("Invalid chain file");
  const c = data as ChainFile;
  if (!isNonEmpty(c.chain_id)) throw new Error("Invalid chain file: chain_id");
  if (!isNonEmpty(c.pretty_name)) throw new Error("Invalid chain file: pretty_name");
  if (!isNonEmpty(c.bech32_prefix)) throw new Error("Invalid chain file: bech32_prefix");
  if (!isNonEmpty(c.network_type)) throw new Error("Invalid chain file: network_type");
  if (!Array.isArray(c.rpc) || c.rpc.length === 0) throw new Error("Invalid chain file: rpc");
  if (!Array.isArray(c.api) || c.api.length === 0) throw new Error("Invalid chain file: api");
  if (!Array.isArray(c.assets) || c.assets.length === 0) throw new Error("Invalid chain file: assets");
  c.rpc.forEach((r) => {
    if (!isNonEmpty(r.address)) throw new Error("Invalid chain file: rpc.address");
  });
  c.api.forEach((a) => {
    if (!isNonEmpty(a.address)) throw new Error("Invalid chain file: api.address");
  });
  c.assets.forEach((asset) => {
    if (!isNonEmpty(asset.base)) throw new Error("Invalid chain file: assets.base");
    if (!isNonEmpty(asset.symbol)) throw new Error("Invalid chain file: assets.symbol");
    if (asset.exponent === undefined || asset.exponent === null)
      throw new Error("Invalid chain file: assets.exponent");
  });
  const stakingDenom = c.staking?.staking_tokens?.[0]?.denom;
  if (!isNonEmpty(stakingDenom)) throw new Error("Invalid chain file: staking.staking_tokens");
  if (!c.assets.some((asset) => asset.base === stakingDenom))
    throw new Error(`Invalid chain file: assets missing staking denom ${stakingDenom}`);
  return c;
}

export async function loadChains(): Promise<ChainConfig[]> {
  const res = await fetch("/chains/manifest.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load chains manifest");
  const manifest = assertManifest(await res.json());

  const chains = await Promise.all(
    manifest.chains.map(async (entry) => {
      const r = await fetch(entry.file, { cache: "no-store" });
      if (!r.ok) throw new Error(`Failed to load chain file: ${entry.file}`);
      const c = assertChainFile(await r.json());
      const rawChainName = c.chain_name && isNonEmpty(c.chain_name) ? c.chain_name : c.chain_id;
      const chainName = rawChainName.replace(/-(mainnet|testnet)$/i, "");
      const stakingDenom = c.staking?.staking_tokens?.[0]?.denom ?? "";
      const feeDenom = c.fees?.fee_tokens?.[0]?.denom;
      const assets: ChainAsset[] = (c.assets ?? []).map((asset) => ({
        base: asset.base ?? "",
        symbol: asset.symbol ?? "",
        display: asset.display,
        exponent: Number(asset.exponent ?? 0),
        logo: asset.logo,
        coingecko_id: asset.coingecko_id
      }));
      return {
        chain_name: chainName,
        chain_id: c.chain_id,
        pretty_name: c.pretty_name,
        bech32_prefix: c.bech32_prefix,
        network_type: c.network_type,
        logo: c.logo,
        theme_color: c.theme_color,
        assets,
        stakingDenom,
        feeDenom,
        rpc: c.rpc,
        api: c.api,
        selectedRpc: c.rpc[0].address,
        selectedApi: c.api[0].address
      } satisfies ChainConfig;
    })
  );

  return chains;
}
