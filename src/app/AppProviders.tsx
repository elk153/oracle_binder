import PersistenceProvider from "./AppProviders/PersistenceProvider.tsx";
import QueryDevToolsProvider from "./AppProviders/QueryDevToolsProvider.tsx";
import { queryClient } from "./AppProviders/queryProvider.ts";
import { ThemeProvider } from "./AppProviders/ThemeProvider.tsx";
import { AuthProvider } from "./AppProviders/AuthProvider.tsx";
import { LanguageProvider } from "./AppProviders/LanguageProvider.tsx";
import PreferencesSync from "../features/preferences/PreferencesSync.tsx";
import { RouterProvider } from "react-router/dom";
import router from "./router.tsx";

export default function AppProviders() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <PersistenceProvider queryClient={queryClient}>
          <QueryDevToolsProvider queryClient={queryClient}>
            <AuthProvider>
              {/* D-075: theme and language follow the account. */}
              <PreferencesSync />
              <RouterProvider router={router} />
            </AuthProvider>
          </QueryDevToolsProvider>
        </PersistenceProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
