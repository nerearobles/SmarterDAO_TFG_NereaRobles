import { CircleHelp, LayoutDashboard, UserRound, Wallet } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function WorkspaceLayout({ children, developer = false }) {
  const dashboard = developer ? "/dev/projects" : "/projects";

  return (
    <div
      className={`dashboard-page ${developer ? "developer-workspace" : "client-workspace"}`}
    >
      <aside className="dashboard-sidebar">
        <span className="sidebar-caption">{developer ? "Developer" : "Client"} workspace</span>

        <nav
          className="dashboard-nav"
          aria-label={developer ? "Developer navigation" : "Client navigation"}
        >
          <NavLink
            to={dashboard}
            className={({ isActive }) => `dashboard-nav-item${isActive ? " active" : ""}`}
          >
            <LayoutDashboard aria-hidden="true" /> Dashboard
          </NavLink>

          <NavLink
            to={developer ? "/dev/profile" : "/profile"}
            className={({ isActive }) => `dashboard-nav-item${isActive ? " active" : ""}`}
          >
            <UserRound aria-hidden="true" /> Profile
          </NavLink>

          <NavLink
            to={developer ? "/dev/payments" : "/payments"}
            className={({ isActive }) => `dashboard-nav-item${isActive ? " active" : ""}`}
          >
            <Wallet aria-hidden="true" /> Payments
          </NavLink>
          <NavLink
            to={developer ? "/dev/help" : "/help"}
            className={({ isActive }) => `dashboard-nav-item${isActive ? " active" : ""}`}
          >
            <CircleHelp aria-hidden="true" /> <span>Help<span className="nav-extra"> & workflow</span></span>
          </NavLink>
        </nav>
      </aside>

      <section className="dashboard-main">{children}</section>
    </div>
  );
}
