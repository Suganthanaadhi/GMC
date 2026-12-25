
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  MessageCircle,
  CalendarDays,
  IdCard,
  LogOut,
  Menu,
  X,
  Home,
  LogIn,
  UserPlus,
} from "lucide-react";

import { useAuth } from "../../context/useAuth";
import "./UserDashboardLayout.css";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Technical Forum",
    path: "/forum",
    icon: MessageCircle,
  },
  {
    label: "Workshops & Events",
    path: "/workshops",
    icon: CalendarDays,
  },
  {
    label: "Membership",
    path: "/membership",
    icon: IdCard,
  },
];

function UserDashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const currentPage =
    navigationItems.find((item) => {
      if (item.path === "/forum") {
        return (
          location.pathname === "/forum" ||
          location.pathname.startsWith("/forum/")
        );
      }

      if (item.path === "/workshops") {
        return (
          location.pathname === "/workshops" ||
          location.pathname.startsWith("/workshops/")
        );
      }

      return location.pathname === item.path;
    })?.label || "Global Minds Club";

  // Lock background scrolling while the mobile drawer is open.
  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      setSidebarOpen(false);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLogoutLoading(false);
    }
  };

  const userName =
    user?.full_name || user?.name || "Guest";

  const userInitial = userName.charAt(0).toUpperCase();

  const isActiveMember = user?.isActiveMember === true;

  return (
    <div className="gmc-app-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="gmc-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        id="gmc-sidebar"
        className={`gmc-sidebar ${
          sidebarOpen ? "gmc-sidebar-open" : ""
        }`}
      >
        <div className="gmc-sidebar-brand">
          <NavLink to="/" className="gmc-brand-link">
            <img
              src="/images/club-logo.png"
              alt="Global Minds Club logo"
            />
            <span>
              GLOBAL MINDS
              <small>CLUB</small>
            </span>
          </NavLink>

          <button
            type="button"
            className="gmc-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={21} />
          </button>
        </div>

        <div className="gmc-sidebar-scroll">
          <div className="gmc-nav-section-label">
            WORKSPACE
          </div>

          <nav className="gmc-navigation" aria-label="Main navigation">
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/dashboard" || item.path === "/membership"}
                  className={({ isActive }) =>
                    `gmc-nav-link ${isActive ? "gmc-nav-link-active" : ""}`
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="gmc-nav-divider" />

          <NavLink
            to="/"
            className="gmc-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <Home size={19} />
            <span>Home</span>
          </NavLink>

          {!user && (
            <>
              <NavLink
                to="/login"
                className="gmc-nav-link"
                onClick={() => setSidebarOpen(false)}
              >
                <LogIn size={19} />
                <span>Login</span>
              </NavLink>

              <NavLink
                to="/register"
                className="gmc-nav-link"
                onClick={() => setSidebarOpen(false)}
              >
                <UserPlus size={19} />
                <span>Create account</span>
              </NavLink>
            </>
          )}
        </div>

        <div className="gmc-sidebar-footer">
          <div className="gmc-user-profile">
            <div className="gmc-user-avatar">
              {userInitial}
            </div>

            <div className="gmc-user-details">
              <strong>{userName}</strong>
              <small>
                {user
                  ? isActiveMember
                    ? "Club Member"
                    : "Registered User"
                  : "Visitor"}
              </small>
            </div>
          </div>

          {user && (
            <button
              type="button"
              className="gmc-logout-button"
              onClick={handleLogout}
              disabled={logoutLoading}
            >
              <LogOut size={17} />
              <span>
                {logoutLoading ? "Logging out..." : "Logout"}
              </span>
            </button>
          )}
        </div>
      </aside>

      <div className="gmc-main-area">
        <header className="gmc-topbar">
          <div className="gmc-topbar-left">
            <button
              type="button"
              className="gmc-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              aria-controls="gmc-sidebar"
            >
              <Menu size={22} />
            </button>

            <div className="gmc-page-heading">
              <span>GLOBAL MINDS / WORKSPACE</span>
              <h2>{currentPage}</h2>
            </div>
          </div>

          {user && (
            <div className="gmc-topbar-user">
              <div className="gmc-user-avatar">
                {userInitial}
              </div>
              <div>
                <strong>{userName}</strong>
                <small>
                  {user?.email || "Global Minds Club"}
                </small>
              </div>
            </div>
          )}
        </header>

        <main className="gmc-page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default UserDashboardLayout;