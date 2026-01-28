import { Outlet, useLocation, NavLink, Link } from "react-router-dom";
import { useLanguage } from "../providers/LanguageProvider";
import { useTheme } from "../providers/ThemeProvider";
import { useChain } from "../../features/chain/ChainContext";

export function AppShell() {
  const loc = useLocation();
  const isHome = loc.pathname === "/";
  const { lang, setLang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { chain } = useChain();
  const pathParts = loc.pathname.split("/").filter(Boolean);
  const isChainPage = pathParts.length > 0 && pathParts[0] === chain.chain_id;
  const isActive = (segment: string) =>
    loc.pathname.startsWith(`/${chain.chain_id}/${segment}`);

  const headerControls = (
    <div className="row" style={{ gap: 8 }}>
      <div
        className="text-sm text-muted"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          background: "color-mix(in srgb, var(--page-bg) 85%, transparent)",
          border: "none",
          borderRadius: 10,
          padding: "4px 6px",
          backdropFilter: "blur(6px)"
        }}
      >
        <span aria-hidden="true" style={{ display: "inline-flex" }}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2" />
            <path d="M12 21v2" />
            <path d="M4.22 4.22l1.42 1.42" />
            <path d="M18.36 18.36l1.42 1.42" />
            <path d="M1 12h2" />
            <path d="M21 12h2" />
            <path d="M4.22 19.78l1.42-1.42" />
            <path d="M18.36 5.64l1.42-1.42" />
          </svg>
        </span>
        <select
          className="input"
          style={{ padding: "4px 6px", fontSize: 12, minWidth: 88, border: "none" }}
          value={theme}
          onChange={(e) => setTheme(e.target.value as "auto" | "light" | "dark")}
          aria-label="Theme"
        >
          <option value="auto">Auto</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
      <div
        className="text-sm text-muted"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          background: "color-mix(in srgb, var(--page-bg) 85%, transparent)",
          border: "none",
          borderRadius: 10,
          padding: "4px 6px",
          backdropFilter: "blur(6px)"
        }}
      >
        <span aria-hidden="true" style={{ display: "inline-flex" }}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20" />
            <path d="M12 2a15.3 15.3 0 0 1 0 20a15.3 15.3 0 0 1 0-20" />
          </svg>
        </span>
        <select
          className="input"
          style={{ padding: "4px 6px", fontSize: 12, minWidth: 72, border: "none" }}
          value={lang}
          onChange={(e) => setLang(e.target.value as "en" | "id" | "my")}
          aria-label="Language"
        >
          <option value="en">EN</option>
          <option value="id">ID</option>
          <option value="my">MY</option>
        </select>
      </div>
    </div>
  );

  const header = (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        backdropFilter: "blur(10px)",
        background: "color-mix(in srgb, var(--page-bg) 88%, transparent)"
      }}
    >
      <div className="container" style={{ padding: "10px 24px" }}>
        <div className="row-between">
          <Link to={'/'}>
          <div className="row" style={{ gap: 10 }}>
            <img
              src="/assets/mjnav.png"
              alt="MJV"
              style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover" }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span className="text-sm text-strong">MJV Explorer</span>
          </div>
          </Link>
          {headerControls}
        </div>
      </div>
      {isChainPage ? (
        <div style={{ borderTop: "1px solid var(--border-color)" }}>
          <div className="container" style={{ padding: "8px 24px" }}>
            <div className="row-between" style={{ gap: 16 }}>
              <div className="row" style={{ gap: 10 }}>
                {chain.logo ? (
                  <img
                    src={chain.logo}
                    alt={chain.pretty_name}
                    style={{ width: 24, height: 24, borderRadius: 6, objectFit: "cover" }}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : null}
                <div className="row" style={{ gap: 8 }}>
                  <span className="text-sm text-strong">{chain.pretty_name}</span>
                  <span className="pill">{chain.chain_id}</span>
                </div>
              </div>
              <nav className="row" style={{ gap: 14, fontSize: 13 }}>
                <NavLink
                  to={`/${chain.chain_id}/overview`}
                  className={`subnav-link ${isActive("overview") ? "active" : ""}`}
                >
                  Overview
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/blocks`}
                  className={`subnav-link ${isActive("blocks") ? "active" : ""}`}
                >
                  Blocks
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/transaction`}
                  className={`subnav-link ${isActive("transaction") ? "active" : ""}`}
                >
                  Transactions
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/validator`}
                  className={`subnav-link ${isActive("validator") ? "active" : ""}`}
                >
                  Validators
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/uptime`}
                  className={`subnav-link ${isActive("uptime") ? "active" : ""}`}
                >
                  Uptime
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/proposals`}
                  className={`subnav-link ${isActive("proposals") ? "active" : ""}`}
                >
                  Proposals
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/params`}
                  className={`subnav-link ${isActive("params") ? "active" : ""}`}
                >
                  Params
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/relayers`}
                  className={`subnav-link ${isActive("relayers") ? "active" : ""}`}
                >
                  Relayers
                </NavLink>
                <NavLink
                  to={`/${chain.chain_id}/government`}
                  className={`subnav-link ${isActive("government") ? "active" : ""}`}
                >
                  Government
                </NavLink>
              </nav>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );

  if (isHome)
    return (
      <>
        {header}
        <Outlet />
      </>
    );

  return (
    <div style={{ fontFamily: "system-ui, sans-serif" }}>
      {header}
      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "16px" }}>
        <Outlet />
      </main>
    </div>
  );
}
