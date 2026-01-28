import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useChain } from "../../features/chain/ChainContext";
import { useLanguage } from "../../app/providers/LanguageProvider";

export function HomePage() {
  const { chains, chain, setChainId, setRpc, setApi } = useChain();
  const navigate = useNavigate();
  const [txHash, setTxHash] = useState("");
  const { t } = useLanguage();

  const groups = useMemo(() => {
    const mainnet = chains.filter((c) => c.network_type === "mainnet");
    const testnet = chains.filter((c) => c.network_type !== "mainnet");
    return [
      { key: "mainnet", title: "Mainnet", items: mainnet },
      { key: "testnet", title: "Testnet", items: testnet }
    ];
  }, [chains]);

  return (
    <div>
      <section className="hero">
        <div className="container stack-12">
          <div className="stack-8">
            <h1 className="text-2xl text-strong">{t("heroTitle")}</h1>
            <p className="text-md text-muted">{t("heroSubtitle")}</p>
          </div>
          <form
            className="input-row"
            onSubmit={(e) => {
              e.preventDefault();
              const hash = txHash.trim();
              if (!hash) return;
              navigate(`/${chain.chain_id}/tx/${hash}`);
            }}
          >
            <input
              className="input"
              placeholder={`${t("searchPlaceholder")} (MTANCESRHC1T3R...)`}
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              aria-label="Search by tx hash"
            />
            <button className="btn btn-primary" type="submit">
              {t("searchButton")}
            </button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {groups.map((group) =>
            group.items.length ? (
              <div key={group.key} className="stack-12" style={{ marginBottom: 24 }}>
                <div className="row-between">
                  <h2 className="text-lg text-strong">{group.title}</h2>
                  <span className="pill">{group.items.length} chains</span>
                </div>
                <div className="grid grid-cols-1 grid-cols-2 grid-cols-3 gap-16">
                  {group.items.map((c) => (
                    <article key={c.chain_id} className="card stack-12">
                      <div className="row" style={{ gap: 12 }}>
                        {c.logo ? (
                          <img
                            src={c.logo}
                            alt={c.pretty_name}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 10,
                              objectFit: "cover",
                              border: "1px solid var(--border-color)"
                            }}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 10,
                              background: "var(--light-bg)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700
                            }}
                          >
                            {c.pretty_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="stack-4">
                          <h3 className="text-lg text-strong">{c.pretty_name}</h3>
                          <div className="text-sm text-muted">{c.chain_id}</div>
                        </div>
                      </div>

                      <div className="row-wrap gap-12">
                        <button
                    className="btn btn-primary"
                    onClick={() => {
                      setChainId(c.chain_id);
                      navigate(`/${c.chain_id}/overview`);
                    }}
                  >
                    {t("openExplorer")}
                  </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => setChainId(c.chain_id)}
                        >
                          Stake
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null
          )}
        </div>
      </section>
    </div>
  );
}
