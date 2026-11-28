import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { getSafeNextPath } from "./authRedirect.ts";
import SignInOptions from "./SignInOptions.tsx";
import "./AuthPages.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isLoading, user } = useAuth();
  const nextPath = getSafeNextPath(searchParams.get("next"));

  useEffect(() => {
    if (!isLoading && user) {
      navigate(nextPath, { replace: true });
    }
  }, [isLoading, navigate, nextPath, user]);

  if (isLoading || user) {
    return (
      <section className="app-v2__page auth-page" aria-live="polite">
        <p className="app-v2__page-text">Checking your session…</p>
      </section>
    );
  }

  return (
    <section className="app-v2__page auth-page">
      <h1 className="app-v2__page-title">Sign in</h1>
      <p className="app-v2__page-text auth-page__intro">
        Sign in or create an account with GitHub or Discord. A new account is created the
        first time you sign in.
      </p>

      <SignInOptions nextPath={nextPath} />
    </section>
  );
}
