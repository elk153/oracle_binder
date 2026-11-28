import PersistenceProvider from "./AppProviders/PersistenceProvider.tsx";
import QueryDevToolsProvider from "./AppProviders/QueryDevToolsProvider.tsx";
import { queryClient } from "./AppProviders/queryProvider.ts";
import { ThemeProvider } from "./AppProviders/ThemeProvider.tsx";
import { AuthProvider } from "./AppProviders/AuthProvider.tsx";
import { LanguageProvider } from "./AppProviders/LanguageProvider.tsx";
import { HandLayoutProvider } from "./AppProviders/HandLayoutProvider.tsx";
import PreferencesSync from "../features/preferences/PreferencesSync.tsx";
import { RouterProvider } from "react-router/dom";
import router from "./router.tsx";

export default function AppProviders() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <HandLayoutProvider>
          <PersistenceProvider queryClient={queryClient}>
            <QueryDevToolsProvider queryClient={queryClient}>
              <AuthProvider>
                {/* D-075, D-081: theme, language and hand layout follow the account. */}
                <PreferencesSync />
                <RouterProvider router={router} />
              </AuthProvider>
            </QueryDevToolsProvider>
          </PersistenceProvider>
        </HandLayoutProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
