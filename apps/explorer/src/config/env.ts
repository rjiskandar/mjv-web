import { z } from "zod";

const EnvSchema = z.object({
  VITE_APP_NAME: z.string().optional(),
  VITE_DEFAULT_CHAIN_ID: z.string().default("cosmoshub-4"),
  VITE_LCD_URL: z.string().url(),
  VITE_RPC_HTTP: z.string().url(),
  VITE_RPC_WS: z.string().url().optional()
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function getEnv(): AppEnv {
  const raw = {
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
    VITE_DEFAULT_CHAIN_ID: import.meta.env.VITE_DEFAULT_CHAIN_ID,
    VITE_LCD_URL: import.meta.env.VITE_LCD_URL,
    VITE_RPC_HTTP: import.meta.env.VITE_RPC_HTTP,
    VITE_RPC_WS: import.meta.env.VITE_RPC_WS
  };

  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error(parsed.error.flatten());
    throw new Error("Invalid environment variables. Check your .env");
  }
  return parsed.data;
}
