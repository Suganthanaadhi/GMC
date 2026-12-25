import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  IdCard,
  Ticket,
  CreditCard,
  MessageCircle,
  Settings,
  Home,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import "../components/layout/UserDashboardLayout.css";

const adminNavigation = [
  { label: "Admin Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Workshop Management", path: "/admin/workshops", icon: CalendarDays },
  { label: "Workshop Registrations", path: "/admin/registrations", icon: Users },
  { label: "Membership Management", path: "/admin/memberships", icon: IdCard },
  { label: "Coupons & Offers", path: "/admin/coupons", icon: Ticket },
  { label: "Payments", path: "/admin/payments", icon: CreditCard },
  { label: "Forum Moderation", path: "/admin/forum", icon: MessageCircle },
  { label: "Settings", path: "/admin/settings", icon: Settings },
];

export default function AdminDashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const userName = user?.full_name || "Administrator";
  const userInitial = userName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="gmc-app-shell">
      <aside className="gmc-sidebar">
        <div className="gmc-sidebar-brand">
          <NavLink to="/" className="gmc-brand-link">
            <img src="/images/club-logo.png" alt="Global Minds Club logo" />
            <span>
              GLOBAL MINDS
              <small>ADMINISTRATION</small>
            </span>
          </NavLink>
        </div>

        <div className="gmc-sidebar-scroll">
          <div className="gmc-nav-section-label">ADMIN WORKSPACE</div>

          <nav className="gmc-navigation" aria-label="Admin navigation">
            {adminNavigation.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end
                className={({ isActive }) =>
                  `gmc-nav-link ${isActive ? "gmc-nav-link-active" : ""}`
                }
              >
                <Icon size={19} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="gmc-nav-divider" />

          <NavLink to="/" className="gmc-nav-link">
            <Home size={19} />
            <span>Visit Website</span>
          </NavLink>
        </div>

        <div className="gmc-sidebar-footer">
          <div className="gmc-user-profile">
            <div className="gmc-user-avatar">{userInitial}</div>
            <div className="gmc-user-details">
              <strong>{userName}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button
            type="button"
            className="gmc-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="gmc-main-area">
        <header className="gmc-topbar">
          <div className="gmc-page-heading">
            <span>GLOBAL MINDS / ADMINISTRATION</span>
            <h2>Admin Panel</h2>
          </div>

          <div className="gmc-topbar-user">
            <div className="gmc-user-avatar">{userInitial}</div>
            <div>
              <strong>{userName}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
        </header>

        <main className="gmc-page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}