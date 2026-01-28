import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./layouts/AppShell";
import { HomePage } from "../pages/Home/HomePage";
import { OverviewPage } from "../pages/Overview/OverviewPage";
import { BlocksPage } from "../pages/Blocks/BlocksPage";
import { TransactionsPage } from "../pages/Transactions/TransactionsPage";
import { ValidatorsPage } from "../pages/Validators/ValidatorsPage";
import { ValidatorDetailsPage } from "../pages/ValidatorDetails/ValidatorDetailsPage";
import { UptimePage } from "../pages/Uptime/UptimePage";
import { ProposalsPage } from "../pages/Proposals/ProposalsPage";
import { ParamsPage } from "../pages/Params/ParamsPage";
import { RelayersPage } from "../pages/Relayers/RelayersPage";
import { GovernmentPage } from "../pages/Government/GovernmentPage";
import { BlockDetailsPage } from "../pages/BlockDetails/BlockDetailsPage";
import { TxDetailsPage } from "../pages/TxDetails/TxDetailsPage";
import { AccountPage } from "../pages/Account/AccountPage";
import { NotFoundPage } from "../pages/NotFound/NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: ":chainId",
        children: [
          { path: "overview", element: <OverviewPage /> },
          { path: "blocks", element: <BlocksPage /> },
          { path: "transaction", element: <TransactionsPage /> },
          { path: "validator", element: <ValidatorsPage /> },
          { path: "validator/:operator", element: <ValidatorDetailsPage /> },
          { path: "uptime", element: <UptimePage /> },
          { path: "proposals", element: <ProposalsPage /> },
          { path: "params", element: <ParamsPage /> },
          { path: "relayers", element: <RelayersPage /> },
          { path: "government", element: <GovernmentPage /> },
          { path: "block/:height", element: <BlockDetailsPage /> },
          { path: "tx/:hash", element: <TxDetailsPage /> },
          { path: "account/:address", element: <AccountPage /> }
        ]
      },
      { path: "*", element: <NotFoundPage /> }
    ]
  }
]);
