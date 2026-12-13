import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Global CSS first, so component CSS imported by the app comes later and wins ties.
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/forms.css";
import "./styles/layout.css";
// D-075: translations are set up before the first render.
import i18n from "./i18n/i18n.ts";
import { loadLanguage } from "./i18n/loadLanguage.ts";
import { isUiLanguage } from "./features/preferences/preferenceStorage.ts";
import AppProviders from "./app/AppProviders.tsx";

const container = document.getElementById("root");

if (!container) {
  throw new Error('Missing the DOM element with id="root"');
}

// Striped frame that marks the dev server; removed from production builds.
if (import.meta.env.DEV) {
  void import("./app/devIndicator.ts");
}

const root = createRoot(container);
const render = () =>
  root.render(
    <StrictMode>
      <AppProviders />
    </StrictMode>,
  );

// D-097: a language other than English is a separate file; the first render
// waits for it, so the page never shows in English first. If it fails to
// load, the app starts in English.
const startLanguage = i18n.language;
if (isUiLanguage(startLanguage)) {
  void loadLanguage(startLanguage).then(render, render);
} else {
  render();
}
