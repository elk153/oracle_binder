import { useTranslation } from "react-i18next";
import "../../locales/auth.ts";
import { useState } from "react";
import { supabase } from "../../services/supabaseClient.ts";
import { getAuthCallbackUrl } from "./authRedirect.ts";
import "./AuthPages.css";

// D-067/D-069: OAuth providers enabled in the Supabase dashboard (D-068).
const SOCIAL_PROVIDERS = [
  { id: "github", label: "GitHub" },
  { id: "discord", label: "Discord" },
] as const;

type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]["id"];

type SignInOptionsProps = {
  /** Where the app returns after signing in; a safe /v2/ path. */
  nextPath: string;
};

/**
 * The GitHub and Discord sign-in buttons (a first sign-in creates the
 * account, D-067). Shared by /v2/login and the preferences page (D-075).
 */
export default function SignInOptions({ nextPath }: SignInOptionsProps) {
  const { t } = useTranslation("auth");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleProviderSignIn(provider: SocialProvider) {
    setErrorMessage("");
    setIsSubmitting(true);

    // On success the browser leaves the app for the provider and returns to
    // /v2/auth/callback, so isSubmitting is only reset when the redirect fails.
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: getAuthCallbackUrl(nextPath) },
    });

    if (error) {
      setErrorMessage(error.message);
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="auth-providers">
        {SOCIAL_PROVIDERS.map((provider) => (
          <button
            key={provider.id}
            type="button"
            className="auth-provider"
            onClick={() => void handleProviderSignIn(provider.id)}
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
          >
            {t("continueWith", { provider: provider.label })}
          </button>
        ))}
      </div>

      {errorMessage && (
        <p className="auth-message auth-message--error" role="alert">
          {errorMessage}
        </p>
      )}
    </>
  );
}
