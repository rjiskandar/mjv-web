import { chainRegistryChainToKeplr } from "@chain-registry/keplr";
import type { ChainRecord, WalletAccount } from "@cosmos-kit/core";
import type { DirectSignResponse, OfflineDirectSigner } from "@cosmjs/proto-signing";

type LumenKey = {
  name: string;
  algo: string;
  pubKey: Uint8Array;
  address: Uint8Array;
  bech32Address: string;
  isNanoLedger: boolean;
};

type LumenOfflineSigner = {
  getAccounts: () => Promise<Array<{ address: string; algo: string; pubkey: Uint8Array }>>;
  signDirect: (signerAddress: string, signDoc: any) => Promise<DirectSignResponse>;
};

type LumenInpage = {
  enable: (chainIds: string | string[]) => Promise<void>;
  getKey: (chainId: string) => Promise<LumenKey>;
  experimentalSuggestChain: (chainInfo: unknown) => Promise<void>;
  getOfflineSigner: (chainId: string) => LumenOfflineSigner;
  getOfflineSignerAuto?: (chainId: string) => Promise<LumenOfflineSigner>;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

export class LumenClient {
  constructor(private client: LumenInpage) { }

  async enable(chainIds: string | string[]) {
    // Check if we can use enable() directly first (some versions of extension support it)
    if (this.client.enable) {
      try {
        await this.client.enable(chainIds);
        return;
      } catch (e) {
        console.warn("enable() failed, trying eth_requestAccounts workaround", e);
      }
    }

    // Fallback to eth_requestAccounts
    await this.client.request({ method: 'eth_requestAccounts' });
  }

  async getAccount(chainId: string): Promise<WalletAccount> {
    // getKey is not implemented in extension v1.0.1, so we use eth_requestAccounts to get the address
    // and mock the rest of the key data.
    let address = "";
    try {
      const accounts = await this.client.request({ method: 'eth_requestAccounts' }) as string[];
      if (accounts && accounts.length > 0) {
        address = accounts[0];
      } else {
        throw new Error("No accounts found");
      }
    } catch (e) {
      console.error("Failed to get account via eth_requestAccounts", e);
      throw e;
    }

    return {
      username: "Lumen User", // Placeholder as we can't get name without getKey
      address: address,
      algo: "secp256k1", // Default for Cosmos
      pubkey: new Uint8Array([]), // We don't have pubkey without getKey
      isNanoLedger: false
    };
  }

  async getSimpleAccount(chainId: string) {
    const { address, username } = await this.getAccount(chainId);
    return { namespace: "cosmos", chainId, address, username };
  }

  getOfflineSigner(chainId: string): OfflineDirectSigner {
    return this.client.getOfflineSigner(chainId) as unknown as OfflineDirectSigner;
  }

  getOfflineSignerDirect(chainId: string): OfflineDirectSigner {
    return this.getOfflineSigner(chainId);
  }

  async signDirect(chainId: string, signer: string, signDoc: any) {
    const signerImpl = this.getOfflineSignerDirect(chainId);
    return signerImpl.signDirect(signer, signDoc);
  }

  async addChain(chainInfo: ChainRecord) {
    const suggestChain = chainRegistryChainToKeplr(
      chainInfo.chain || {} as any, // Handle potential undefined chain
      chainInfo.assetList ? [chainInfo.assetList] : []
    );
    await this.client.experimentalSuggestChain(suggestChain);
  }
}
