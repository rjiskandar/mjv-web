import { createContext, PropsWithChildren, useContext, useMemo, useState } from "react";

type Lang = "en" | "id" | "my";

type Dictionary = Record<string, { en: string; id: string; my: string }>;

const DICT: Dictionary = {
  heroTitle: {
    en: "MJV Explorer",
    id: "MJV Explorer",
    my: "MJV Explorer"
  },
  heroSubtitle: {
    en: "Explore Cosmos networks with trusted endpoints, latest blocks, and fast transaction search.",
    id: "Jelajahi jaringan Cosmos dengan endpoint terpercaya, blok terbaru, dan pencarian transaksi yang cepat.",
    my: "Terokai rangkaian Cosmos dengan endpoint dipercayai, blok terkini, dan carian transaksi pantas."
  },
  searchPlaceholder: {
    en: "Search tx hash",
    id: "Cari tx hash",
    my: "Cari tx hash"
  },
  searchButton: {
    en: "Search",
    id: "Cari",
    my: "Cari"
  },
  showEndpoints: {
    en: "Show Endpoints",
    id: "Tampilkan Endpoints",
    my: "Tunjukkan Endpoint"
  },
  hideEndpoints: {
    en: "Hide Endpoints",
    id: "Sembunyikan Endpoints",
    my: "Sembunyikan Endpoint"
  },
  openExplorer: {
    en: "Open Explorer",
    id: "Buka Explorer",
    my: "Buka Explorer"
  },
  setDefault: {
    en: "Set Default",
    id: "Jadikan Default",
    my: "Jadikan Default"
  },
  chainId: {
    en: "Chain ID",
    id: "Chain ID",
    my: "Chain ID"
  },
  bech32Prefix: {
    en: "Bech32 Prefix",
    id: "Bech32 Prefix",
    my: "Bech32 Prefix"
  },
  rpcEndpoint: {
    en: "RPC Endpoint",
    id: "RPC Endpoint",
    my: "RPC Endpoint"
  },
  restEndpoint: {
    en: "REST Endpoint",
    id: "REST Endpoint",
    my: "REST Endpoint"
  },
  language: {
    en: "Language",
    id: "Bahasa",
    my: "Bahasa"
  }
};

const LS_KEY = "explorer.lang";

type LanguageContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: keyof typeof DICT) => string;
};

const LanguageCtx = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: PropsWithChildren) {
  const saved = typeof window !== "undefined" ? (localStorage.getItem(LS_KEY) as Lang | null) : null;
  const [lang, setLangState] = useState<Lang>(saved ?? "en");

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof window !== "undefined") localStorage.setItem(LS_KEY, next);
  };

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (key) => DICT[key]?.[lang] ?? DICT[key].en
    }),
    [lang]
  );

  return <LanguageCtx.Provider value={value}>{children}</LanguageCtx.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageCtx);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
