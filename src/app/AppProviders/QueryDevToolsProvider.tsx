import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : () => null;

type QueryDevToolsProviderProps = {
  queryClient: QueryClient;
  children: ReactNode;
};

export default function QueryDevToolsProvider({
  queryClient,
  children,
}: QueryDevToolsProviderProps) {
  return (
    <Suspense>
      {/* Top right: at the bottom it covered the last mobile navbar item
          (Preferences, D-075). Development only. */}
      <ReactQueryDevtools client={queryClient} initialIsOpen={false} buttonPosition="top-right" />
      {children}
    </Suspense>
  );
}
