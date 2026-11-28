import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { useTheme } from "../../app/AppProviders/ThemeContext.ts";
import LogoutIcon from "../../assets/icons/navigation/LogoutIcon.tsx";
import SignInOptions from "../auth/SignInOptions.tsx";
import useSignOut from "../auth/useSignOut.ts";
import NavThemeToggle from "../navigation/NavThemeToggle.tsx";
import "./PreferencesPage.css";

/**
 * D-075: the user preferences page (/v2/preferences), opened from the last
 * navbar item. It gathers the personal settings that used to sit in the
 * navbar (theme, Log out) and, when signed out, the sign-in buttons. The
 * language choice joins it with the translations (D-075 phase 3).
 */
export default function PreferencesPage() {
  const { user, isLoading } = useAuth();
  const { theme } = useTheme();
  const signOut = useSignOut();
  const accountName =
    user?.email ??
    (typeof user?.user_metadata.user_name === "string" ? user.user_metadata.user_name : null);

  return (
    <section className="page preferences-page">
      <header className="page__heading preferences-page__heading">
        <h1 className="page__title">Preferences</h1>
      </header>

      <section className="preferences-page__section" aria-labelledby="preferences-theme">
        <h2 id="preferences-theme" className="preferences-page__section-title">
          Theme
        </h2>
        <div className="preferences-page__row">
          <NavThemeToggle />
          <span className="preferences-page__value">
            {theme === "dark" ? "Dark" : "Light"}
          </span>
        </div>
      </section>

      <section className="preferences-page__section" aria-labelledby="preferences-account">
        <h2 id="preferences-account" className="preferences-page__section-title">
          Account
        </h2>
        {isLoading ? (
          <p className="preferences-page__text" role="status">
            Checking your session…
          </p>
        ) : user ? (
          <>
            {accountName && (
              <p className="preferences-page__text">Signed in as {accountName}</p>
            )}
            <button
              type="button"
              className="preferences-page__logout"
              onClick={() => void signOut.signOut()}
              disabled={signOut.isSigningOut}
            >
              <LogoutIcon />
              <span>{signOut.isSigningOut ? "Logging out…" : "Log out"}</span>
            </button>
            {signOut.error && (
              <p className="auth-message auth-message--error" role="alert">
                Could not log out: {signOut.error}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="preferences-page__text">
              Sign in or create an account with GitHub or Discord. A new account is created
              the first time you sign in.
            </p>
            <SignInOptions nextPath="/v2/preferences" />
          </>
        )}
      </section>
    </section>
  );
}
