import { createContext, PropsWithChildren, useContext } from "react";
import { RuntimeConfig } from "../../config/runtime";

type ConfigContextValue = {
  config: RuntimeConfig;
};

const ConfigCtx = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({
  config,
  children
}: PropsWithChildren<{ config: RuntimeConfig }>) {
  return <ConfigCtx.Provider value={{ config }}>{children}</ConfigCtx.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigCtx);
  if (!ctx) throw new Error("useConfig must be used within ConfigProvider");
  return ctx;
}
