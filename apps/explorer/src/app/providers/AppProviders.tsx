import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PropsWithChildren, useState } from "react";
import { ChainProvider } from "../../features/chain/ChainContext";
import { LanguageProvider } from "./LanguageProvider";
import { ThemeProvider } from "./ThemeProvider";
import { WalletProvider } from "./WalletProvider";

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            staleTime: 8_000
          }
        }
      })
  );

  return (
    <ThemeProvider>
      <LanguageProvider>
        <WalletProvider>
          <QueryClientProvider client={queryClient}>
            <ChainProvider>{children}</ChainProvider>
          </QueryClientProvider>
        </WalletProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
