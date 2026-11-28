import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";

// Development only: the devtools and their position CSS load together, in a
// chunk a production build leaves out.
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      Promise.all([
        import("@tanstack/react-query-devtools"),
        import("./QueryDevToolsProvider.css"),
      ]).then(([module]) => ({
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
      {/* Every corner holds a control (D-075), so the open button sits at
          the middle of the right edge: "top-right" moved down by
          QueryDevToolsProvider.css. Development only. */}
      <ReactQueryDevtools client={queryClient} initialIsOpen={false} buttonPosition="top-right" />
      {children}
    </Suspense>
  );
}
