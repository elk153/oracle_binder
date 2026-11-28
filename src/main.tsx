import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Global CSS first, so component CSS imported by the app comes later and wins ties.
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/forms.css";
import "./styles/layout.css";
// D-075: translations are set up before the first render.
import "./i18n/i18n.ts";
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

root.render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
