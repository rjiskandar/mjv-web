import { z } from "zod";
import { getEnv } from "./env";

const RuntimeSchema = z.object({
  appName: z.string().optional(),
  defaultChainId: z.string().min(1),
  lcdUrl: z.string().url(),
  rpcHttp: z.string().url(),
  rpcWs: z.string().url().optional(),
  bech32Prefix: z.string().min(1).default("cosmos")
});

export type RuntimeConfig = z.infer<typeof RuntimeSchema>;

function getEnvFallback(): RuntimeConfig {
  const env = getEnv();
  return {
    appName: env.VITE_APP_NAME,
    defaultChainId: env.VITE_DEFAULT_CHAIN_ID,
    lcdUrl: env.VITE_LCD_URL,
    rpcHttp: env.VITE_RPC_HTTP,
    rpcWs: env.VITE_RPC_WS,
    bech32Prefix: "cosmos"
  };
}

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const fallback = getEnvFallback();
  try {
    const res = await fetch("/config.runtime.json", { cache: "no-store" });
    if (!res.ok) return fallback;
    const data = await res.json();
    const parsed = RuntimeSchema.safeParse(data);
    if (!parsed.success) {
      // eslint-disable-next-line no-console
      console.warn("Invalid runtime config, using env fallback", parsed.error.flatten());
      return fallback;
    }
    return parsed.data;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Failed to load runtime config, using env fallback", err);
    return fallback;
  }
}
