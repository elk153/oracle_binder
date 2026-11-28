import { useTranslation } from "react-i18next";
import "../../locales/auth.ts";
import { Link, Outlet, useLocation } from "react-router";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import "./AuthPages.css";

export default function RequireAuth() {
  const { isLoading, user } = useAuth();
  const { t } = useTranslation("auth");
  const location = useLocation();

  if (isLoading) {
    return (
      <section className="app-v2__page auth-page" aria-live="polite" aria-busy="true">
        <p className="app-v2__page-text">{t("checkingSession")}</p>
      </section>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}${location.hash}`;
    const loginPath = `/v2/login?next=${encodeURIComponent(nextPath)}`;

    return (
      <section className="app-v2__page auth-page">
        <h1 className="app-v2__page-title">{t("required")}</h1>
        <p className="app-v2__page-text auth-page__intro">{t("accessIntro")}</p>
        <Link className="auth-submit auth-submit--link" to={loginPath}>
          {t("signIn")}
        </Link>
      </section>
    );
  }

  return <Outlet />;
}
