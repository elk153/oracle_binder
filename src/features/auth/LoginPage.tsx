import { useTranslation } from "react-i18next";
import "../../locales/auth.ts";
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
  const { t } = useTranslation("auth");
  const nextPath = getSafeNextPath(searchParams.get("next"));

  useEffect(() => {
    if (!isLoading && user) {
      navigate(nextPath, { replace: true });
    }
  }, [isLoading, navigate, nextPath, user]);

  if (isLoading || user) {
    return (
      <section className="app-v2__page auth-page" aria-live="polite">
        <p className="app-v2__page-text">{t("checkingSession")}</p>
      </section>
    );
  }

  return (
    <section className="app-v2__page auth-page">
      <h1 className="app-v2__page-title">{t("signIn")}</h1>
      <p className="app-v2__page-text auth-page__intro">{t("intro")}</p>

      <SignInOptions nextPath={nextPath} />
    </section>
  );
}
