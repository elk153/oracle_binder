import { useTranslation } from "react-i18next";
import "../../locales/auth.ts";
import { useState } from "react";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";

/**
 * D-075: signs the user out and reports progress and errors. A custom hook,
 * so the preferences page owns the Log out button without copying the
 * logic that used to live in NavBar.
 */
export default function useSignOut() {
  const { signOut } = useAuth();
  const { t } = useTranslation("auth");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut(): Promise<boolean> {
    setError("");
    setIsSigningOut(true);
    try {
      const { error: signOutError } = await signOut();
      if (signOutError) {
        setError(signOutError.message);
        return false;
      }
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("signOutFailed"));
      return false;
    } finally {
      setIsSigningOut(false);
    }
  }

  return { signOut: handleSignOut, isSigningOut, error };
}
