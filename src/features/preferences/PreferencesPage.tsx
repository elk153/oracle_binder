import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { useHandLayout } from "../../app/AppProviders/HandLayoutContext.ts";
import { useLanguage } from "../../app/AppProviders/LanguageContext.ts";
import { useTheme } from "../../app/AppProviders/ThemeContext.ts";
import LogoutIcon from "../../assets/icons/navigation/LogoutIcon.tsx";
import SignInOptions from "../auth/SignInOptions.tsx";
import useSignOut from "../auth/useSignOut.ts";
import NavThemeToggle from "../navigation/NavThemeToggle.tsx";
import { useWindowWidth } from "../card-browser/useWindowWidth.ts";
import {
  HAND_BREAKPOINT_MAX,
  HAND_BREAKPOINT_MIN,
  HAND_BREAKPOINT_STEP,
  HAND_LAYOUTS,
  UI_LANGUAGES,
  UI_LANGUAGE_NAMES,
} from "./preferenceStorage.ts";
import "../../locales/auth.ts";
import "../../locales/preferences.ts";
import "./PreferencesPage.css";

/**
 * D-075: the user preferences page (/v2/preferences), opened from the last
 * navbar item. It gathers the personal settings that used to sit in the
 * navbar (theme, Log out), the interface language and, when signed out, the
 * sign-in buttons. Language and theme are saved on the device and, when
 * signed in, to the account (PreferencesSync). D-081 adds the layout of the
 * hand of the day on small screens, saved the same way; D-083 the window
 * width at which Home switches to it.
 */
export default function PreferencesPage() {
  const { user, isLoading } = useAuth();
  const { theme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const { handLayout, setHandLayout, handBreakpoint, setHandBreakpoint } = useHandLayout();
  // D-083: the slider shows the value while it is dragged and saves it only
  // when it is let go (or a key is released), so one drag is one save.
  const [breakpointDraft, setBreakpointDraft] = useState<number | null>(null);
  const shownBreakpoint = breakpointDraft ?? handBreakpoint;
  const windowWidth = useWindowWidth();
  const homeLayout = windowWidth <= shownBreakpoint ? handLayout : "fan";

  function commitBreakpoint() {
    if (breakpointDraft !== null) setHandBreakpoint(breakpointDraft);
    setBreakpointDraft(null);
  }
  const { t } = useTranslation("preferences");
  const { t: tAuth } = useTranslation("auth");
  const { t: tCommon } = useTranslation();
  const signOut = useSignOut();
  const accountName =
    user?.email ??
    (typeof user?.user_metadata.user_name === "string" ? user.user_metadata.user_name : null);

  return (
    <section className="page preferences-page">
      <header className="page__heading preferences-page__heading">
        <h1 className="page__title">{t("title")}</h1>
      </header>

      <section className="preferences-page__section" aria-labelledby="preferences-language">
        <h2 id="preferences-language" className="preferences-page__section-title">
          {t("language")}
        </h2>
        {/* Toggle buttons in a group; each language is written in its own
            name, so it can be found whatever language is showing. */}
        <div className="preferences-page__choices" role="group" aria-labelledby="preferences-language">
          {UI_LANGUAGES.map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              className={`preferences-page__choice${
                language === code ? " preferences-page__choice--selected" : ""
              }`}
              aria-pressed={language === code}
              onClick={() => setLanguage(code)}
            >
              {UI_LANGUAGE_NAMES[code]}
            </button>
          ))}
        </div>
      </section>

      <section className="preferences-page__section" aria-labelledby="preferences-theme">
        <h2 id="preferences-theme" className="preferences-page__section-title">
          {t("theme")}
        </h2>
        <div className="preferences-page__row">
          <NavThemeToggle />
          <span className="preferences-page__value">
            {tCommon(theme === "dark" ? "theme.dark" : "theme.light")}
          </span>
        </div>
      </section>

      <section className="preferences-page__section" aria-labelledby="preferences-hand-layout">
        <h2 id="preferences-hand-layout" className="preferences-page__section-title">
          {t("handLayout")}
        </h2>
        <div className="preferences-page__choices" role="group" aria-labelledby="preferences-hand-layout">
          {HAND_LAYOUTS.map((layout) => (
            <button
              key={layout}
              type="button"
              className={`preferences-page__choice${
                handLayout === layout ? " preferences-page__choice--selected" : ""
              }`}
              aria-pressed={handLayout === layout}
              aria-describedby="preferences-hand-layout-hint"
              onClick={() => setHandLayout(layout)}
            >
              {t(layout === "carousel" ? "handLayoutCarousel" : "handLayoutSpotlight")}
            </button>
          ))}
        </div>
        <p id="preferences-hand-layout-hint" className="preferences-page__text">
          {t(handLayout === "carousel" ? "handLayoutCarouselHint" : "handLayoutSpotlightHint")}
        </p>
        <div className="preferences-page__range">
          <label className="preferences-page__range-label" htmlFor="preferences-hand-breakpoint">
            <span>{t("handBreakpoint")}</span>
            <output className="preferences-page__range-value" htmlFor="preferences-hand-breakpoint">
              {t("handBreakpointValue", { width: shownBreakpoint })}
            </output>
          </label>
          <input
            id="preferences-hand-breakpoint"
            className="preferences-page__range-input"
            type="range"
            min={HAND_BREAKPOINT_MIN}
            max={HAND_BREAKPOINT_MAX}
            step={HAND_BREAKPOINT_STEP}
            value={shownBreakpoint}
            aria-valuetext={t("handBreakpointValue", { width: shownBreakpoint })}
            aria-describedby="preferences-hand-breakpoint-now"
            onChange={(event) => setBreakpointDraft(Number(event.currentTarget.value))}
            onPointerUp={commitBreakpoint}
            onKeyUp={commitBreakpoint}
            onBlur={commitBreakpoint}
          />
          <p
            id="preferences-hand-breakpoint-now"
            className="preferences-page__text preferences-page__range-now"
            aria-live="polite"
          >
            {t(
              homeLayout === "fan"
                ? "handBreakpointNowFan"
                : homeLayout === "carousel"
                  ? "handBreakpointNowCarousel"
                  : "handBreakpointNowSpotlight",
              { width: windowWidth },
            )}
          </p>
        </div>
      </section>

      <section className="preferences-page__section" aria-labelledby="preferences-account">
        <h2 id="preferences-account" className="preferences-page__section-title">
          {t("account")}
        </h2>
        {isLoading ? (
          <p className="preferences-page__text" role="status">
            {tAuth("checkingSession")}
          </p>
        ) : user ? (
          <>
            {accountName && (
              <p className="preferences-page__text">{t("signedInAs", { name: accountName })}</p>
            )}
            <button
              type="button"
              className="preferences-page__logout"
              onClick={() => void signOut.signOut()}
              disabled={signOut.isSigningOut}
              aria-busy={signOut.isSigningOut || undefined}
            >
              <LogoutIcon />
              <span>{signOut.isSigningOut ? t("loggingOut") : t("logOut")}</span>
            </button>
            {signOut.error && (
              <p className="auth-message auth-message--error" role="alert">
                {t("logOutFailed", { message: signOut.error })}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="preferences-page__text">{tAuth("intro")}</p>
            <SignInOptions nextPath="/v2/preferences" />
          </>
        )}
      </section>
    </section>
  );
}
