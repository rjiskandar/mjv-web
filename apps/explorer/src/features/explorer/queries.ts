import { useQuery } from "@tanstack/react-query";
import { lcdBlockByHeight, lcdLatestBlock, lcdTxByHash } from "../../shared/api/lcd";
import type { SimpleBlock } from "./types";

type QueryOptions = {
  refetchInterval?: number;
  onSwitch?: (base: string) => void;
};

export function useLatestBlock(lcdUrl: string | string[], options?: QueryOptions) {
  return useQuery({
    queryKey: ["latestBlock", lcdUrl],
    queryFn: async () => {
      const res = await lcdLatestBlock(lcdUrl, options?.onSwitch);
      const h = Number(res.block.header.height);
      return {
        height: h,
        time: res.block.header.time,
        chainId: res.block.header.chain_id
      } satisfies SimpleBlock;
    },
    refetchInterval: options?.refetchInterval
  });
}

export function useLatestBlocks(
  lcdUrl: string | string[],
  limit = 10,
  options?: QueryOptions
) {
  return useQuery({
    queryKey: ["latestBlocks", lcdUrl, limit],
    queryFn: async () => {
      const latest = await lcdLatestBlock(lcdUrl, options?.onSwitch);
      const latestHeight = Number(latest.block.header.height);

      const heights = Array.from({ length: limit }, (_, i) => String(latestHeight - i)).filter(
        (h) => Number(h) > 0
      );

      const results = await Promise.allSettled(
        heights.map((h) => lcdBlockByHeight(lcdUrl, h, options?.onSwitch))
      );

      return results
        .flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
        .map((b) => ({
          height: Number(b.block.header.height),
          time: b.block.header.time,
          chainId: b.block.header.chain_id
        }))
        .sort((a, b) => b.height - a.height);
    },
    refetchInterval: options?.refetchInterval
  });
}

export function useBlockByHeight(lcdUrl: string | string[], height: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ["blockByHeight", lcdUrl, height],
    queryFn: () => lcdBlockByHeight(lcdUrl, height, options?.onSwitch),
    enabled: Boolean(height)
  });
}

export function useTxByHash(lcdUrl: string | string[], hash: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ["txByHash", lcdUrl, hash],
    queryFn: () => lcdTxByHash(lcdUrl, hash, options?.onSwitch),
    enabled: Boolean(hash)
  });
}
