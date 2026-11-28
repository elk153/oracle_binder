import { resolvePath, useLocation, useNavigate, useResolvedPath } from "react-router";
import { useTranslation } from "react-i18next";
import navItems, { preloadPage } from "./navItems";
import useScrollVisibility from "../../hooks/useScrollVisibility";

export default function NavBarMobile() {
  const scrollVisible = useScrollVisibility({ threshold: 10, topGuard: 40 });
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const routeBasePath = useResolvedPath(".").pathname;
  const { t } = useTranslation();

  return (
    <nav
      className={`nav-bar nav-bar--mobile nav-surface${scrollVisible ? "" : " nav-bar--hidden"}`}
      data-visible={scrollVisible}
      // Lets the notification stack find this bar (useMobileNavbar, D-080).
      data-navbar="mobile"
      aria-label={t("nav.label")}
    >
      <div className="nav-bar__row">
        <ul className="nav-bar__list">
          {navItems.map(({ id, path, preload, Icon }) => {
            const label = t(`nav.${id}`);
            const isActive = pathname === resolvePath(path, routeBasePath).pathname;
            return (
              <li key={id}>
                <button
                  type="button"
                  className={`nav-item${isActive ? " is-active" : ""}`}
                  onClick={() => navigate(path)}
                  onPointerEnter={() => preloadPage(preload)}
                  onFocus={() => preloadPage(preload)}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={label}
                >
                  <Icon />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
