import { useEffect, useState } from "react";
import {
  Users,
  CalendarDays,
  UserCheck,
  ClipboardList,
  CreditCard,
  IndianRupee,
  MessageSquare,
  TrendingUp,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./AdminDashboard.css";

const numberFormat = new Intl.NumberFormat("en-IN");

const currencyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <article className="admin-stat-card">
      <div className="admin-stat-card-top">
        <div className={`admin-stat-icon ${color}`}>
          <Icon size={23} />
        </div>
        <span>{title}</span>
      </div>

      <h2>{value}</h2>
      <p>{description}</p>
    </article>
  );
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/dashboard");

      if (!response.data?.dashboard) {
        throw new Error("Invalid dashboard response from server.");
      }

      setDashboard(response.data.dashboard);
    } catch (err) {
      console.error(
        "Admin dashboard error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = dashboard
    ? [
        {
          title: "TOTAL USERS",
          value: numberFormat.format(Number(dashboard.total_users || 0)),
          description: "Registered accounts",
          icon: Users,
          color: "orange",
        },
        {
          title: "ACTIVE MEMBERSHIPS",
          value: numberFormat.format(Number(dashboard.active_memberships || 0)),
          description: "Currently active memberships",
          icon: UserCheck,
          color: "green",
        },
        {
          title: "TOTAL WORKSHOPS",
          value: numberFormat.format(Number(dashboard.total_workshops || 0)),
          description: `${numberFormat.format(
            Number(dashboard.published_workshops || 0)
          )} published`,
          icon: CalendarDays,
          color: "cyan",
        },
        {
          title: "WORKSHOP REGISTRATIONS",
          value: numberFormat.format(
            Number(dashboard.total_workshop_registrations || 0)
          ),
          description: `${numberFormat.format(
            Number(dashboard.confirmed_registrations || 0)
          )} confirmed or attended`,
          icon: ClipboardList,
          color: "purple",
        },
        {
          title: "PENDING MEMBERSHIPS",
          value: numberFormat.format(
            Number(dashboard.pending_membership_applications || 0)
          ),
          description: "Awaiting review",
          icon: Users,
          color: "orange",
        },
        {
          title: "SUCCESSFUL PAYMENTS",
          value: numberFormat.format(
            Number(dashboard.successful_payments || 0)
          ),
          description: "Payments marked as paid",
          icon: CreditCard,
          color: "green",
        },
        {
          title: "TOTAL PAYMENT AMOUNT",
          value: currencyFormat.format(
            Number(dashboard.total_payment_amount || 0)
          ),
          description: "Recorded successful payments",
          icon: IndianRupee,
          color: "cyan",
        },
        {
          title: "PENDING SUGGESTIONS",
          value: numberFormat.format(
            Number(dashboard.pending_workshop_suggestions || 0)
          ),
          description: "Workshop suggestions to review",
          icon: MessageSquare,
          color: "purple",
        },
      ]
    : [];

  return (
    <div className="admin-dashboard">
      <section className="admin-dashboard-welcome">
        <div>
          <span className="admin-section-kicker">
            ADMINISTRATION OVERVIEW
          </span>

          <h1>Welcome to your workspace</h1>

          <p>
            Monitor Global Minds Club activity, memberships,
            workshops and payments.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </section>

      {error && (
        <div className="admin-dashboard-error">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {loading && !dashboard ? (
        <div className="admin-dashboard-loading">
          Loading dashboard statistics...
        </div>
      ) : dashboard ? (
        <>
          <section className="admin-stats-grid">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </section>

          <section className="admin-dashboard-note">
            <div className="admin-note-icon">
              <TrendingUp size={22} />
            </div>

            <div>
              <h3>Platform overview</h3>
              <p>
                These figures reflect the current records in your
                Global Minds Club database. Use the administration
                sections to manage workshops, registrations and
                membership applications.
              </p>
            </div>
          </section>
        </>
      ) : (
        !error && (
          <div className="admin-dashboard-loading">
            No dashboard data is available.
          </div>
        )
      )}
    </div>
  );
}