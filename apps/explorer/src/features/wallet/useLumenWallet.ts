import { useEffect, useState, useCallback } from "react";

// Type definitions for Lumen Wallet (EIP-1193 compatible)
interface LumenProvider {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    enable: () => Promise<string[]>; // Added enable method from inject.js
    on: (event: string, handler: (...args: unknown[]) => void) => void;
    removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
    isLumen?: boolean;
}

declare global {
    interface Window {
        lumen?: LumenProvider;
    }
}

type WalletStatus = "Disconnected" | "Connecting" | "Connected" | "Error";

interface UseLumenWalletResult {
    status: WalletStatus;
    address: string | null;
    isAvailable: boolean;
    connect: () => Promise<void>;
    disconnect: () => void;
    error: string | null;
}

export function useLumenWallet(chainId: string = "lumen"): UseLumenWalletResult {
    const [status, setStatus] = useState<WalletStatus>("Disconnected");
    const [address, setAddress] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isAvailable, setIsAvailable] = useState(false);

    // Check availability
    useEffect(() => {
        const checkAvailability = () => {
            if (typeof window !== "undefined" && window.lumen) {
                setIsAvailable(true);
            }
        };

        checkAvailability();
        const handleReady = () => setIsAvailable(true);
        window.addEventListener("lumen_keystone_ready", handleReady);
        return () => window.removeEventListener("lumen_keystone_ready", handleReady);
    }, []);

    // Check existing connection on mount
    useEffect(() => {
        const checkExistingConnection = async () => {
            if (!window.lumen) return;

            try {
                // We use eth_accounts to check if already connected without prompting
                const accounts = (await window.lumen.request({
                    method: "eth_accounts",
                })) as string[];

                if (accounts && accounts.length > 0) {
                    setAddress(accounts[0]);
                    setStatus("Connected");
                }
            } catch (err) {
                console.debug("No existing connection or error checking:", err);
            }
        };

        if (isAvailable) {
            void checkExistingConnection();
        }
    }, [isAvailable]);

    // Handle account changes
    useEffect(() => {
        if (!window.lumen) return;

        const handleAccountsChanged = (accounts: unknown) => {
            const accts = accounts as string[];
            if (accts.length === 0) {
                setAddress(null);
                setStatus("Disconnected");
            } else {
                setAddress(accts[0]);
                setStatus("Connected");
            }
        };

        window.lumen.on("accountsChanged", handleAccountsChanged);
        return () => {
            window.lumen?.removeListener("accountsChanged", handleAccountsChanged);
        };
    }, [isAvailable]);

    const connect = useCallback(async () => {
        if (!window.lumen) {
            setError("Lumen Wallet is not installed");
            setStatus("Error");
            return;
        }

        try {
            setStatus("Connecting");
            setError(null);

            console.log("[useLumenWallet] Connecting...");

            // Try enable() first as it is explicitly defined in inject.js
            let accounts: string[] = [];

            if (typeof window.lumen.enable === 'function') {
                try {
                    const result = await window.lumen.enable();
                    if (Array.isArray(result) && result.length > 0) {
                        accounts = result;
                    }
                } catch (e) {
                    console.warn("[useLumenWallet] enable() failed, trying request directly", e);
                }
            }

            if (accounts.length === 0) {
                const response = await window.lumen.request({
                    method: "eth_requestAccounts",
                });

                if (Array.isArray(response)) {
                    accounts = response as string[];
                } else if (typeof response === 'string') {
                    accounts = [response];
                } else if (response && (response as any).address) {
                    accounts = [(response as any).address];
                } else if (response && (response as any).items) { // Handle potential wrapper
                    accounts = (response as any).items;
                }
            }

            console.log("[useLumenWallet] Retrieved accounts:", accounts);

            if (accounts && accounts.length > 0) {
                setAddress(accounts[0]);
                setStatus("Connected");
            } else {
                throw new Error("No accounts returned. Please check if your wallet is unlocked and has an account created.");
            }

        } catch (err) {
            const error = err as Error & { code?: number };
            console.error("[useLumenWallet] Connect error:", err);

            if (error.code === 4001) {
                setError("User denied connection");
            } else if (error.message === 'Request timeout') {
                setError("Connection timed out. Please check your Lumen Wallet extension for pending requests.");
            } else {
                setError(error.message || "Failed to connect. Please unlock your wallet.");
            }
            setStatus("Error");
        }
    }, []);

    const disconnect = useCallback(() => {
        setAddress(null);
        setStatus("Disconnected");
        setError(null);
    }, []);

    return { status, address, isAvailable, connect, disconnect, error };
}
