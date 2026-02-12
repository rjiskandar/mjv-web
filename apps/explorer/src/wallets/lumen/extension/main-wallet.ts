import { MainWalletBase } from "@cosmos-kit/core";
import { ChainLumenExtension } from "./chain-wallet";
import { LumenClient } from "./client";
import type { Wallet } from "@cosmos-kit/core";

export class LumenExtensionWallet extends MainWalletBase {
  constructor(walletInfo: Wallet) {
    super(walletInfo, ChainLumenExtension);
  }

  async initClient() {
    this.initingClient();
    try {
      if (typeof window === "undefined") {
        this.initClientDone(undefined);
        return;
      }

      let lumen = (window as any).lumen;
      if (!lumen) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 2000);
          const handler = () => {
            clearTimeout(timer);
            window.removeEventListener("lumen_keystone_ready", handler);
            resolve();
          };
          window.addEventListener("lumen_keystone_ready", handler, { once: true });
        });
        lumen = (window as any).lumen;
      }

      this.initClientDone(lumen ? new LumenClient(lumen) : undefined);
    } catch (error) {
      this.initClientError(error as Error);
    }
  }
}
