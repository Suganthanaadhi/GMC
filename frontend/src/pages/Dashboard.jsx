import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Code2,
  Coins,
  LogOut,
  MessageCircle,
  UserRound,
  ArrowUpRight,
  IdCard,
  Bell,
  Menu,
  X,
  LayoutDashboard,
  Settings,
  Award,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import api from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const {
    user,
    logout,
    refreshUser,
    loading: authLoading,
  } = useAuth();

  const [membershipData, setMembershipData] = useState(null);
  const [membershipLoading, setMembershipLoading] = useState(true);

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const [logoutLoading, setLogoutLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch the latest user information after authentication is restored.
  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;

    const loadDashboard = async () => {
      try {
        setDashboardLoading(true);
        setDashboardError("");

        await refreshUser();
      } catch (error) {
        if (active) {
          setDashboardError(
            error.response?.data?.message ||
              "Unable to load your dashboard information."
          );
        }
      } finally {
        if (active) {
          setDashboardLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, [authLoading, user?.id, refreshUser]);

  // Fetch membership information only after authentication is ready.
  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;

    const loadMembership = async () => {
      try {
        setMembershipLoading(true);

        const response = await api.get("/membership/me");

        if (active) {
          setMembershipData(response.data);
        }
      } catch (error) {
        if (active) {
          console.error(
            "Membership loading error:",
            error.response?.data || error.message
          );
        }
      } finally {
        if (active) {
          setMembershipLoading(false);
        }
      }
    };

    loadMembership();

    return () => {
      active = false;
    };
  }, [authLoading, user?.id]);

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      setDashboardError("Unable to log out. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  // Wait until authentication restoration is complete.
  if (authLoading) {
    return (
      <div className="route-loading">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isActiveMember = membershipData?.isActiveMember === true;

  const membershipState = membershipData?.membershipState;

  const membershipStatusLabel = {
    not_applied: "Not a member",
    submitted: "Application submitted",
    under_review: "Under review",
    approved: "Approved",
    rejected: "Application rejected",
    pending: "Membership pending",
    expired: "Membership expired",
    suspended: "Membership suspended",
    cancelled: "Membership cancelled",
  };

  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Not available";

  const membership = membershipData?.membership;

  return (
    <div className="dashboard-page dashboard-layout">

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="dashboard-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`dashboard-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <Link to="/" className="dashboard-brand">
          <img src="/images/club-logo.png" alt="Global Minds Club" />

          <span>
            GLOBAL MINDS
            <small>CLUB</small>
          </span>
        </Link>

        <div className="dashboard-nav-label">
          WORKSPACE
        </div>

        <nav className="dashboard-nav">
          <Link
            to="/dashboard"
            className="dashboard-nav-link active"
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link
            to="/forum"
            className="dashboard-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <MessageCircle size={19} />
            Technical Forum
          </Link>

          <Link
            to="/workshops"
            className="dashboard-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <CalendarDays size={19} />
            Workshops & Events
          </Link>

          <Link
            to="/membership"
            className="dashboard-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IdCard size={19} />
            Membership
          </Link>
        </nav>

        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-sidebar-user">
            <div className="dashboard-avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="dashboard-sidebar-user-info">
              <strong>{user?.full_name || "User"}</strong>
              <small>
                {isActiveMember ? "Club Member" : "Registered User"}
              </small>
            </div>
          </div>

          <button
            className="dashboard-sidebar-logout"
            onClick={handleLogout}
            disabled={logoutLoading}
          >
            <LogOut size={17} />
            {logoutLoading ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="dashboard-main">

        {/* TOP HEADER */}
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              className="dashboard-menu-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation"
            >
              {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
            </button>

            <div>
              <span className="dashboard-breadcrumb">
                WORKSPACE / DASHBOARD
              </span>
              <h2>Dashboard</h2>
            </div>
          </div>

          <div className="dashboard-topbar-right">
            <button
              className="dashboard-icon-button"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="dashboard-topbar-profile">
              <div className="dashboard-avatar">
                {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div>
                <strong>{user?.full_name || "User"}</strong>
                <small>
                  {isActiveMember ? "Active Member" : "Registered User"}
                </small>
              </div>
            </div>
          </div>
        </header>

        {/* DASHBOARD CONTENT */}
        <main className="dashboard-content">

          {dashboardError && (
            <div className="dashboard-alert">
              {dashboardError}
            </div>
          )}

          {/* WELCOME */}
          <section className="dashboard-welcome-panel">
            <div>
              <span className="section-kicker">
                YOUR COMMUNITY SPACE
              </span>

              <h1>
                Welcome back, {user?.full_name?.split(" ")[0] || "there"}!
              </h1>

              <p>
                Learn, connect, share knowledge and grow with Global Minds Club.
              </p>
            </div>

            <div className="dashboard-welcome-status">
              <span className={`dashboard-status-dot ${
                isActiveMember ? "member-dot" : ""
              }`} />

              {isActiveMember ? "Active Member" : "Registered User"}
            </div>
          </section>

          {/* STATISTICS */}
          <section className="dashboard-stats">
            <div className="dashboard-stat-card">
              <div className="dashboard-stat-top">
                <div className="dashboard-stat-icon orange">
                  <Coins size={22} />
                </div>
                <span>FORUM WALLET</span>
              </div>

              <h2>
                {dashboardLoading
                  ? "..."
                  : Number(user?.wallet_balance ?? 0)}
              </h2>

              <p>Available credits</p>
            </div>

            <div className="dashboard-stat-card">
              <div className="dashboard-stat-top">
                <div className="dashboard-stat-icon green">
                  <UserRound size={22} />
                </div>
                <span>ACCOUNT</span>
              </div>

              <h2 className="dashboard-stat-text">
                {user?.account_status || "Active"}
              </h2>

              <p>Account status</p>
            </div>

            <div className="dashboard-stat-card">
              <div className="dashboard-stat-top">
                <div className="dashboard-stat-icon cyan">
                  <Code2 size={22} />
                </div>
                <span>COMMUNITY</span>
              </div>

              <h2 className="dashboard-stat-text">
                {isActiveMember ? "Member" : "User"}
              </h2>

              <p>Account category</p>
            </div>
          </section>

          {/* MAIN GRID */}
          <div className="dashboard-main-grid">

            {/* LEFT COLUMN */}
            <div className="dashboard-primary-column">

              {/* QUICK ACCESS */}
              <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="section-kicker">GET STARTED</span>
                    <h2>Explore your community</h2>
                  </div>
                </div>

                <div className="dashboard-actions">

                  <Link to="/forum" className="dashboard-action-card">
                    <div className="dashboard-action-icon orange">
                      <MessageCircle size={23} />
                    </div>

                    <div>
                      <h3>Technical Forum</h3>
                      <p>
                        Ask questions, share answers and learn together.
                      </p>
                    </div>

                    <ArrowUpRight size={18} className="dashboard-action-arrow" />
                  </Link>

                  <Link to="/workshops" className="dashboard-action-card">
                    <div className="dashboard-action-icon green">
                      <CalendarDays size={23} />
                    </div>

                    <div>
                      <h3>Workshops & Events</h3>
                      <p>
                        Discover upcoming workshops and learning opportunities.
                      </p>
                    </div>

                    <ArrowUpRight size={18} className="dashboard-action-arrow" />
                  </Link>

                </div>
              </section>

              {/* RECENT ACTIVITY PLACEHOLDER */}
              <section className="dashboard-panel dashboard-activity-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="section-kicker">YOUR PROGRESS</span>
                    <h2>Recent activity</h2>
                  </div>
                </div>

                <div className="dashboard-empty-state">
                  <div className="dashboard-empty-icon">
                    <MessageCircle size={25} />
                  </div>

                  <h3>Your activity will appear here</h3>

                  <p>
                    Your recent forum questions, answers and workshop
                    registrations will be displayed here.
                  </p>

                  <Link to="/forum">
                    Explore the forum <ArrowUpRight size={15} />
                  </Link>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN */}
            <aside className="dashboard-secondary-column">

              {/* MEMBERSHIP PANEL */}
              <section className="dashboard-membership-panel">
                {membershipLoading ? (
                  <div className="dashboard-membership-loading">
                    Checking membership status...
                  </div>
                ) : isActiveMember ? (
                  <>
                    <div className="dashboard-membership-heading">
                      <Award size={23} />
                      <span>YOUR MEMBERSHIP</span>
                    </div>

                    <h2>Welcome, Member!</h2>

                    <p>
                      Your Global Minds Club membership is active.
                    </p>

                    <div className="dashboard-digital-card">
                      <div className="dashboard-digital-card-top">
                        <strong>GLOBAL MINDS CLUB</strong>
                        <Award size={23} />
                      </div>

                      <div className="dashboard-digital-card-title">
                        DIGITAL MEMBERSHIP
                      </div>

                      <h3>{user?.full_name}</h3>

                      <div className="dashboard-membership-code">
                        <span>MEMBERSHIP ID</span>
                        <strong>
                          {membership?.membership_code || "Not available"}
                        </strong>
                      </div>

                      <div className="dashboard-membership-dates">
                        <div>
                          <span>START DATE</span>
                          <strong>
                            {membership?.start_date
                              ? new Date(membership.start_date).toLocaleDateString("en-IN")
                              : "—"}
                          </strong>
                        </div>

                        <div>
                          <span>VALID UNTIL</span>
                          <strong>
                            {membership?.end_date
                              ? new Date(membership.end_date).toLocaleDateString("en-IN")
                              : "—"}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <Link
                      to="/membership"
                      className="dashboard-membership-link"
                    >
                      View membership details
                      <ArrowUpRight size={16} />
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="dashboard-membership-heading">
                      <IdCard size={23} />
                      <span>CLUB MEMBERSHIP</span>
                    </div>

                    <h2>Become a club member</h2>

                    <p>
                      Take the next step and become an official Global Minds
                      Club member.
                    </p>

                    {membershipState &&
                      membershipState !== "not_applied" && (
                        <div className="dashboard-application-status">
                          <span>Application status</span>
                          <strong>
                            {membershipStatusLabel[membershipState] ||
                              membershipState}
                          </strong>
                        </div>
                      )}

                    <Link
                      to="/membership"
                      className="dashboard-membership-button"
                    >
                      {membershipState === "submitted" ||
                      membershipState === "under_review"
                        ? "View application"
                        : membershipState === "expired"
                        ? "Renew membership"
                        : "Explore membership"}
                      <ArrowUpRight size={17} />
                    </Link>
                  </>
                )}
              </section>

              {/* ACCOUNT SUMMARY */}
              <section className="dashboard-panel dashboard-account-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="section-kicker">YOUR ACCOUNT</span>
                    <h2>Account overview</h2>
                  </div>
                  <Settings size={19} />
                </div>

                <div className="dashboard-account-row">
                  <span>Full name</span>
                  <strong>{user?.full_name || "—"}</strong>
                </div>

                <div className="dashboard-account-row">
                  <span>Email</span>
                  <strong>{user?.email || "—"}</strong>
                </div>

                <div className="dashboard-account-row">
                  <span>Joined</span>
                  <strong>{joinedDate}</strong>
                </div>

                <div className="dashboard-account-row">
                  <span>Account role</span>
                  <strong>{user?.role || "User"}</strong>
                </div>
              </section>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;