import { LumenExtensionWallet } from "./extension/main-wallet";
import { lumenExtensionInfo } from "./extension/registry";

const lumenExtension = new LumenExtensionWallet(lumenExtensionInfo);

export const wallets = [lumenExtension];
