
import { useEffect, useState } from "react";
import {
  RefreshCw,
  Users,
  CalendarDays,
  CreditCard,
  Search,
} from "lucide-react";

import api from "../services/api";
import "./AdminWorkshopRegistrations.css";

const REGISTRATION_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "attended",
];

const PAYMENT_STATUSES = [
  "not_required",
  "pending",
  "paid",
  "failed",
  "refunded",
];

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const formatLabel = (value) => {
  if (!value) return "—";

  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export default function AdminWorkshopRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [workshops, setWorkshops] = useState([]);

  const [workshopId, setWorkshopId] = useState("");
  const [registrationStatus, setRegistrationStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWorkshops = async () => {
    try {
      const response = await api.get("/admin/workshops", {
        params: { page: 1, limit: 100 },
      });

      setWorkshops(response.data?.workshops || []);
    } catch (err) {
      console.error("Unable to load workshops:", err);
    }
  };

  const loadRegistrations = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: 10,
      };

      if (workshopId) params.workshop_id = workshopId;
      if (registrationStatus) {
        params.registration_status = registrationStatus;
      }
      if (paymentStatus) params.payment_status = paymentStatus;

      const response = await api.get(
        "/admin/workshop-registrations",
        { params }
      );

      if (!Array.isArray(response.data?.registrations)) {
        throw new Error("Invalid registrations response.");
      }

      setRegistrations(response.data.registrations);
      setPagination(
        response.data.pagination || {
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load workshop registrations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkshops();
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [page, workshopId, registrationStatus, paymentStatus]);

  const filteredRegistrations = registrations.filter((item) => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return true;

    return (
      item.full_name?.toLowerCase().includes(term) ||
      item.email?.toLowerCase().includes(term) ||
      item.workshop_title?.toLowerCase().includes(term)
    );
  });

  const resetFilters = () => {
    setWorkshopId("");
    setRegistrationStatus("");
    setPaymentStatus("");
    setSearchTerm("");
    setPage(1);
  };

  return (
    <div className="admin-workshop-registrations">

      <section className="awr-page-heading">
        <div>
          <h1>Workshop Registrations</h1>
          <p>View and manage participant registrations and payments.</p>
        </div>
      </section>

      {error && (
        <div className="awr-error">
          {error}
        </div>
      )}

      <section className="awr-overview">
        <article className="awr-overview-card">
          <div className="awr-overview-icon">
            <Users size={21} />
          </div>
          <div>
            <span>Registrations matching filters</span>
            <strong>{pagination.total}</strong>
          </div>
        </article>

        <article className="awr-overview-card">
          <div className="awr-overview-icon">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Workshops available</span>
            <strong>{workshops.length}</strong>
          </div>
        </article>

        <article className="awr-overview-card">
          <div className="awr-overview-icon">
            <CreditCard size={21} />
          </div>
          <div>
            <span>Records on this page</span>
            <strong>{registrations.length}</strong>
          </div>
        </article>
      </section>

      <section className="awr-filter-panel">

        <div className="awr-filter-heading">
          <div>
            <h3>Registration Records</h3>
            <span>{pagination.total} total matching records</span>
          </div>

          <button
            type="button"
            className="awr-refresh-button"
            onClick={() => {
              loadWorkshops();
              loadRegistrations();
            }}
            disabled={loading}
            aria-label="Refresh registrations"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <div className="awr-filters">

          <div className="awr-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search this page by name, email or workshop..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={workshopId}
            onChange={(event) => {
              setPage(1);
              setWorkshopId(event.target.value);
            }}
          >
            <option value="">All workshops</option>
            {workshops.map((workshop) => (
              <option key={workshop.id} value={workshop.id}>
                {workshop.title}
              </option>
            ))}
          </select>

          <select
            value={registrationStatus}
            onChange={(event) => {
              setPage(1);
              setRegistrationStatus(event.target.value);
            }}
          >
            <option value="">All registration statuses</option>
            {REGISTRATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatLabel(status)}
              </option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(event) => {
              setPage(1);
              setPaymentStatus(event.target.value);
            }}
          >
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatLabel(status)}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="awr-reset-button"
            onClick={resetFilters}
          >
            Reset
          </button>

        </div>
      </section>

      <section className="awr-table-container">
        {loading ? (
          <div className="awr-empty-state">
            Loading registrations...
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="awr-empty-state">
            <Users size={34} />
            <strong>No registrations found</strong>
            <span>
              Try changing your filters or search term.
            </span>
          </div>
        ) : (
          <div className="awr-table-scroll">
            <table className="awr-table">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Workshop</th>
                  <th>Registered On</th>
                  <th>Registration Status</th>
                  <th>Payment Status</th>
                  <th>Payment Details</th>
                </tr>
              </thead>

              <tbody>
                {filteredRegistrations.map((item) => {
                  const latestPayment = Array.isArray(item.payments)
                    ? item.payments[0]
                    : null;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="awr-participant">
                          <strong>{item.full_name}</strong>
                          <span>{item.email}</span>
                        </div>
                      </td>

                      <td>
                        <div className="awr-workshop-name">
                          <strong>{item.workshop_title}</strong>
                          <span>
                            {formatDate(item.start_at)}
                          </span>
                        </div>
                      </td>

                      <td>{formatDate(item.created_at)}</td>

                      <td>
                        <span
                          className={`awr-status awr-registration-${item.registration_status}`}
                        >
                          {formatLabel(item.registration_status)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`awr-status awr-payment-${item.payment_status}`}
                        >
                          {formatLabel(item.payment_status)}
                        </span>
                      </td>

                      <td>
                        {latestPayment ? (
                          <div className="awr-payment-details">
                            <strong>
                              {latestPayment.currency || "INR"}{" "}
                              {Number(latestPayment.amount || 0).toLocaleString("en-IN")}
                            </strong>
                            <span>
                              {latestPayment.provider || "Payment provider"}
                            </span>
                            {latestPayment.verified_at && (
                              <small>
                                Verified: {formatDate(latestPayment.verified_at)}
                              </small>
                            )}
                          </div>
                        ) : (
                          <span className="awr-no-payment">
                            No payment record
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && pagination.totalPages > 1 && (
        <div className="awr-pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {pagination.totalPages}
          </span>

          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      )}

    </div>
  );
}