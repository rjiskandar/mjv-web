import { buildApiTargets, getJson, getJsonWithFallback } from "./http";

export type LatestBlockResponse = {
  block: {
    header: { height: string; chain_id: string; time: string };
  };
};

export type BlockByHeightResponse = LatestBlockResponse;

export type TxByHashResponse = {
  tx_response?: {
    txhash: string;
    height: string;
    timestamp: string;
    code?: number;
    raw_log?: string;
  };
};

export function lcdLatestBlock(lcdUrl: string | string[], onSwitch?: (base: string) => void) {
  if (Array.isArray(lcdUrl)) {
    return getJsonWithFallback<LatestBlockResponse>(
      buildApiTargets(lcdUrl, "/cosmos/base/tendermint/v1beta1/blocks/latest"),
      onSwitch
    );
  }
  return getJson<LatestBlockResponse>(`${lcdUrl}/cosmos/base/tendermint/v1beta1/blocks/latest`);
}

export function lcdBlockByHeight(
  lcdUrl: string | string[],
  height: string,
  onSwitch?: (base: string) => void
) {
  if (Array.isArray(lcdUrl)) {
    return getJsonWithFallback<BlockByHeightResponse>(
      buildApiTargets(lcdUrl, `/cosmos/base/tendermint/v1beta1/blocks/${height}`),
      onSwitch
    );
  }
  return getJson<BlockByHeightResponse>(
    `${lcdUrl}/cosmos/base/tendermint/v1beta1/blocks/${height}`
  );
}

export function lcdTxByHash(
  lcdUrl: string | string[],
  hash: string,
  onSwitch?: (base: string) => void
) {
  if (Array.isArray(lcdUrl)) {
    return getJsonWithFallback<TxByHashResponse>(
      buildApiTargets(lcdUrl, `/cosmos/tx/v1beta1/txs/${hash}`),
      onSwitch
    );
  }
  return getJson<TxByHashResponse>(`${lcdUrl}/cosmos/tx/v1beta1/txs/${hash}`);
}
