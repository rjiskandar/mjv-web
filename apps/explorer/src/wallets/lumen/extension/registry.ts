import type { Wallet } from "@cosmos-kit/core";

export const lumenExtensionInfo: Wallet = {
  name: "lumen-extension",
  prettyName: "Lumen Wallet",
  mode: "extension",
  logo: "/assets/lumen.png",
  mobileDisabled: true,
  rejectMessage: { source: "Request rejected" },
  connectEventNamesOnWindow: ["lumen_keystone_ready"],
  supportedChains: ["lumen"]
};
