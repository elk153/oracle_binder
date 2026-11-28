import NavBarDesktop from "./NavBarDesktop.tsx";
import NavBarMobile from "./NavBarMobile.tsx";
import "./navbar-shared.css";
import "./navbar-desktop.css";
import "./navbar-mobile.css";

/**
 * Drop <NavBar /> once, near the root of the app (inside the Router).
 * Both bars render in the DOM; navbar-desktop.css / navbar-mobile.css
 * use the same breakpoint to show exactly one of them at a time, so
 * there's no layout-shift flash from a JS-driven media query check.
 *
 * The theme toggle and Log out moved to the preferences page (D-075), so
 * both bars now show the same seven items whether signed in or not.
 */
export default function NavBar() {
  return (
    <>
      <NavBarDesktop />
      <NavBarMobile />
    </>
  );
}
