import { resolvePath, useLocation, useNavigate, useResolvedPath } from "react-router";
import navItems, { preloadPage } from "./navItems";
import useScrollVisibility from "../../hooks/useScrollVisibility";

export default function NavBarDesktop() {
  const visible = useScrollVisibility({ threshold: 12, topGuard: 56 });
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const routeBasePath = useResolvedPath(".").pathname;

  return (
    <header
      className={`nav-bar nav-bar--desktop nav-surface${visible ? "" : " nav-bar--hidden"}`}
      data-visible={visible}
    >
      <nav className="nav-bar__row" aria-label="Primary">
        <ul className="nav-bar__list">
          {navItems.map(({ id, label, path, preload, Icon }) => {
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
                >
                  <Icon />
                  <span className="nav-label">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
