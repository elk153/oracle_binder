import { useTranslation } from "react-i18next";
import "../../locales/scan.ts";
import "../../locales/auth.ts";
import { Link, useLocation, useNavigate } from "react-router";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import ScanCamera from "./ScanCamera.tsx";
import AddScanner from "./AddScanner.tsx";
import type { CardBrowserCard } from "../card-browser/types.ts";
import "./ScanPage.css";

// The scanner modes (D-061). The mode lives in the URL (?mode=), so a reload
// keeps it and Back returns to the mode choice. "test" is the development-
// only Test mode (camera facts, readings and sample saving, no action); in a
// production build the parser does not accept it, so ?mode=test shows the
// mode choice.
const ALL_SCAN_MODES = ["identify", "add", "test"] as const;
type ScanMode = (typeof ALL_SCAN_MODES)[number];
const SCAN_MODES: readonly ScanMode[] = import.meta.env.DEV
  ? ALL_SCAN_MODES
  : ALL_SCAN_MODES.filter((mode) => mode !== "test");

// Titles are translations (scan namespace, D-075), except the
// development-only Test mode, which stays English.
const MODE_TITLE_KEYS = {
  identify: "page.identifyTitle",
  add: "page.addTitle",
} as const;

export default function ScanPage() {
  const { t } = useTranslation("scan");
  // No default: a missing or unknown ?mode= means "no mode chosen yet".
  // history: "push" adds a browser history entry when a mode is picked.
  const [mode, setMode] = useQueryState(
    "mode",
    parseAsStringLiteral(SCAN_MODES).withOptions({ history: "push" }),
  );

  const navigate = useNavigate();

  // Identify mode (D-063): open the found printing on the search page. The
  // search runs for the card's name and ?card= opens the details overlay on
  // this exact printing. It is a normal history entry, so Back returns to the
  // scanner; leaving this page also stops the camera.
  function openCard(card: CardBrowserCard) {
    const params = new URLSearchParams({ q: card.name, card: card.id });
    navigate(`/v2/search?${params.toString()}`);
  }

  if (mode === null) {
    return <ModeChoice onChoose={setMode} />;
  }

  return (
    <section className="page scan-page">
      <div className="page__heading scan-page__heading">
        <h1 className="page__title">
          {mode === "test" ? "Test the scanner" : t(MODE_TITLE_KEYS[mode])}
        </h1>
        <button
          type="button"
          className="page__action scan-page__change"
          onClick={() => setMode(null)}
        >
          {t("page.changeMode")}
        </button>
      </div>
      {mode === "add" ? (
        <AddModeGate />
      ) : mode === "test" ? (
        <ScanCamera testMode />
      ) : (
        <ScanCamera onFound={openCard} />
      )}
    </section>
  );
}

type ModeChoiceProps = {
  onChoose: (mode: ScanMode) => void;
};

function ModeChoice({ onChoose }: ModeChoiceProps) {
  const { t } = useTranslation("scan");
  return (
    <section className="page scan-page">
      <div className="page__heading scan-page__heading">
        <h1 className="page__title">{t("page.title")}</h1>
      </div>
      <p className="scan-page__intro">{t("page.intro")}</p>
      <div className="scan-page__modes">
        <button
          type="button"
          className="scan-page__mode"
          onClick={() => onChoose("identify")}
        >
          <span className="scan-page__mode-title">{t("page.identify")}</span>
          <span className="scan-page__mode-text">
            {t("page.identifyText")}
          </span>
        </button>
        <button
          type="button"
          className="scan-page__mode"
          onClick={() => onChoose("add")}
        >
          <span className="scan-page__mode-title">{t("page.add")}</span>
          <span className="scan-page__mode-text">
            {t("page.addText")}
          </span>
        </button>
        {import.meta.env.DEV && (
          <button
            type="button"
            className="scan-page__mode scan-page__mode--dev"
            onClick={() => onChoose("test")}
          >
            <span className="scan-page__mode-title">Test (development)</span>
            <span className="scan-page__mode-text">
              Camera facts, readings and sample saving. Nothing is opened or added; each
              capture is kept until you reset it.
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

// Add mode needs a signed-in user, because binders and decks belong to one.
// The route itself stays public (Identify works signed out), so the check
// happens here instead of in RequireAuth.
function AddModeGate() {
  const { t } = useTranslation("scan");
  const { t: tAuth } = useTranslation("auth");
  const { isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <p className="page__message" aria-live="polite" aria-busy="true">
        {tAuth("checkingSession")}
      </p>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}`;
    return (
      <div className="scan-page__signin">
        <p className="page__message">{t("page.signInToAdd")}</p>
        <Link
          className="page__action scan-page__signin-link"
          to={`/v2/login?next=${encodeURIComponent(nextPath)}`}
        >
          {t("page.signIn")}
        </Link>
      </div>
    );
  }

  return <AddScanner />;
}
