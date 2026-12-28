import { LogOut } from "lucide-react";
import Brand from "../components/Brand";
import { useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const isSignup = location.pathname.startsWith("/signup");
  const isProjects = location.pathname.startsWith("/projects");
  const isProfile = location.pathname.startsWith("/profile");
  const isWideLayout =
    location.pathname === "/" ||
    location.pathname === "/help" ||
    isProjects ||
    isProfile ||
    location.pathname.startsWith("/payments") ||
    location.pathname.startsWith("/dev/");

  useEffect(() => {
    document.title = "Smarter DAO";
    if (!location.hash) {
      window.scrollTo(0, 0);
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }, [location.pathname, location.hash]);

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="navbar">
        <Link to="/" className="home-link">
          <Brand />
        </Link>

        <div className="cta-signup">
          {user ? (
            <>
              <span className="muted sm-hide">{user.name || user.email}</span>
              <button className="btn pill" onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" /> Log out
              </button>
            </>
          ) : isSignup ? (
            <>
              <span className="muted sm-hide">Already have an account?</span>
              <Link to="/login" className="btn green pill">
                Log in
              </Link>
            </>
          ) : (
            <>
              {location.pathname === "/" ? (
                <Link to="/login" className="btn green pill">
                  Log in
                </Link>
              ) : (
                <span className="muted sm-hide">Don't have an account yet?</span>
              )}
              <Link to="/signup" className={location.pathname === "/" ? "btn" : "btn green"}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={`container ${isWideLayout ? "container-wide" : ""}`}
      >
        <Outlet />
      </main>
    </div>
  );
}
