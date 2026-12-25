
import { useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Pencil,
  CalendarDays,
  Users,
  X,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./AdminWorkshops.css";

const EMPTY_FORM = {
  title: "",
  description: "",
  resource_person: "",
  venue: "",
  start_at: "",
  end_at: "",
  registration_fee: "0",
  capacity: "",
  banner_image: "",
  status: "draft",
};

const STATUSES = ["draft", "published", "completed", "cancelled"];

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Invalid date"
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const toDateInput = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
};

export default function AdminWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [selectedBanner, setSelectedBanner] = useState(null);
const [bannerPreview, setBannerPreview] = useState("");

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;

      const response = await api.get("/admin/workshops", { params });

      if (!Array.isArray(response.data?.workshops)) {
        throw new Error("Invalid workshops response from server.");
      }

      setWorkshops(response.data.workshops);
      setPagination(
        response.data.pagination || { total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load workshops."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkshops();
  }, [page, statusFilter]);

  useEffect(() => {
  if (!selectedBanner) {
    setBannerPreview(form.banner_image || "");
    return;
  }

  const previewUrl = URL.createObjectURL(selectedBanner);
  setBannerPreview(previewUrl);

  return () => URL.revokeObjectURL(previewUrl);
}, [selectedBanner, form.banner_image]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setNotice("");
    setModalOpen(true);
    setSelectedBanner(null);
  };

  const openEditModal = (workshop) => {
    setEditingId(workshop.id);
    setForm({
      title: workshop.title || "",
      description: workshop.description || "",
      resource_person: workshop.resource_person || "",
      venue: workshop.venue || "",
      start_at: toDateInput(workshop.start_at),
      end_at: toDateInput(workshop.end_at),
      registration_fee: String(workshop.registration_fee ?? 0),
      capacity: workshop.capacity == null
        ? ""
        : String(workshop.capacity),
      banner_image: workshop.banner_image || "",
      status: workshop.status || "draft",
    });

    setError("");
    setNotice("");
    setModalOpen(true);
    setSelectedBanner(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  
const handleSubmit = async (event) => {
  event.preventDefault();

  try {
    setSaving(true);
    setError("");
    setNotice("");

    const payload = new FormData();

    payload.append("title", form.title.trim());
    payload.append("description", form.description.trim());
    payload.append("resource_person", form.resource_person.trim());
    payload.append("venue", form.venue.trim());

    payload.append(
      "start_at",
      form.start_at
        ? new Date(form.start_at).toISOString()
        : ""
    );

    payload.append(
      "end_at",
      form.end_at
        ? new Date(form.end_at).toISOString()
        : ""
    );

    payload.append(
      "registration_fee",
      String(Number(form.registration_fee))
    );

    payload.append(
      "capacity",
      form.capacity === "" ? "" : String(Number(form.capacity))
    );

    if (!editingId) {
      payload.append("status", form.status);
    }

    if (selectedBanner) {
      payload.append("banner", selectedBanner);
    }

    if (!editingId) {
      await api.post("/admin/workshops", payload);
    } else {
      await api.put(`/admin/workshops/${editingId}`, payload);
    }

    setModalOpen(false);
    setSelectedBanner(null);

    setNotice(
      editingId
        ? "Workshop updated successfully."
        : "Workshop created successfully."
    );

    await loadWorkshops();
  } catch (err) {
    setError(
      err.response?.data?.message ||
        err.message ||
        "Unable to save workshop."
    );
  } finally {
    setSaving(false);
  }
};


  const changeStatus = async (workshop, status) => {
    const confirmed = window.confirm(
      `Change "${workshop.title}" status to ${status}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setNotice("");

      await api.patch(
        `/admin/workshops/${workshop.id}/status`,
        { status }
      );

      setNotice(`Workshop status changed to ${status}.`);
      await loadWorkshops();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update workshop status."
      );
    }
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  return (
    <div className="admin-workshops">
      <section className="aw-page-heading">
  <h1>Workshop Management</h1>

  <button
    className="aw-primary-button"
    type="button"
    onClick={openCreateModal}
  >
    <Plus size={18} />
    Create Workshop
  </button>
</section>

      {error && (
        <div className="aw-message aw-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {notice && (
        <div className="aw-message aw-success">
          {notice}
        </div>
      )}

      <section className="aw-toolbar">
        <div>
          <strong>All Workshops</strong>
          <span>{pagination.total || 0} total records</span>
        </div>

        <div className="aw-toolbar-actions">
          <select
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            aria-label="Filter workshops by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="aw-icon-button"
            onClick={loadWorkshops}
            disabled={loading}
            aria-label="Refresh workshops"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </section>

      <section className="aw-workshop-list">
        {loading ? (
          <div className="aw-empty-state">Loading workshops...</div>
        ) : workshops.length === 0 ? (
          <div className="aw-empty-state">
            <CalendarDays size={34} />
            <strong>No workshops found</strong>
            <span>Create a workshop to get started.</span>
          </div>
        ) : (
          workshops.map((workshop) => (
            <article className="aw-workshop-card" key={workshop.id}>
              <div className="aw-workshop-image">
  {workshop.banner_image ? (
    <img
  src={
    workshop.banner_image?.startsWith("http")
      ? workshop.banner_image
      : workshop.banner_image?.startsWith("/uploads/")
        ? `http://localhost:5000${workshop.banner_image}`
        : workshop.banner_image
          ? workshop.banner_image
          : ""
  }
  alt={`${workshop.title} banner`}
  onError={(event) => {
    event.currentTarget.style.display = "none";
  }}
/>
  ) : (
    <div className="aw-image-placeholder">
      <ImageIcon size={30} />
      <span>No banner</span>
    </div>
  )}
</div>

              <div className="aw-workshop-info">
                <div className="aw-workshop-title-row">
                  <h3>{workshop.title}</h3>
                  <span className={`aw-status status-${workshop.status}`}>
                    {workshop.status}
                  </span>
                </div>

                <p className="aw-workshop-meta">
                  <CalendarDays size={15} />
                  {formatDate(workshop.start_at)}
                </p>

                <p className="aw-workshop-meta">
                  <Users size={15} />
                  {workshop.registered_count ?? 0} confirmed / attended
                  {workshop.capacity != null
                    ? ` · ${workshop.available_seats ?? 0} seats left`
                    : " · Unlimited capacity"}
                </p>

                <div className="aw-workshop-bottom">
                  <strong>
                    ₹{Number(workshop.registration_fee || 0).toLocaleString("en-IN")}
                  </strong>

                  <div className="aw-card-actions">
                    <button
                      type="button"
                      className="aw-secondary-button"
                      onClick={() => openEditModal(workshop)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    {workshop.status === "draft" && (
                      <button
                        type="button"
                        className="aw-publish-button"
                        onClick={() => changeStatus(workshop, "published")}
                      >
                        Publish
                      </button>
                    )}

                    {workshop.status === "published" && (
                      <button
                        type="button"
                        className="aw-secondary-button"
                        onClick={() => changeStatus(workshop, "draft")}
                      >
                        Unpublish
                      </button>
                    )}
                    {workshop.status === "published" && (
  <button
    type="button"
    className="aw-publish-button"
    onClick={() => changeStatus(workshop, "completed")}
  >
    Mark as Completed
  </button>
)}

                    {workshop.status !== "completed" &&
                      workshop.status !== "cancelled" && (
                        <button
                          type="button"
                          className="aw-danger-button"
                          onClick={() => changeStatus(workshop, "cancelled")}
                        >
                          Cancel
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </section>

      {!loading && pagination.totalPages > 1 && (
        <div className="aw-pagination">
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

      {modalOpen && (
        <div className="aw-modal-backdrop" onMouseDown={closeModal}>
          <section
            className="aw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aw-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="aw-modal-header">
              <div>
                <span className="admin-section-kicker">
                  WORKSHOP DETAILS
                </span>
                <h2 id="aw-modal-title">
                  {editingId ? "Edit Workshop" : "Create Workshop"}
                </h2>
              </div>

              <button
                type="button"
                className="aw-icon-button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="aw-form-grid">
                <label className="aw-field aw-field-full">
                  Workshop title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    maxLength={250}
                    required
                  />
                </label>

                <label className="aw-field aw-field-full">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={4}
                  />
                </label>

                <label className="aw-field">
                  Resource person
                  <input
                    name="resource_person"
                    value={form.resource_person}
                    onChange={handleChange}
                  />
                </label>

                <label className="aw-field">
                  Venue
                  <input
                    name="venue"
                    value={form.venue}
                    onChange={handleChange}
                  />
                </label>

                <label className="aw-field">
                  Start date and time
                  <input
                    type="datetime-local"
                    name="start_at"
                    value={form.start_at}
                    onChange={handleChange}
                  />
                </label>

                <label className="aw-field">
                  End date and time
                  <input
                    type="datetime-local"
                    name="end_at"
                    value={form.end_at}
                    onChange={handleChange}
                  />
                </label>

                <label className="aw-field">
                  Registration fee (₹)
                  <input
                    type="number"
                    name="registration_fee"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    value={form.registration_fee}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="aw-field">
                  Capacity
                  <input
                    type="number"
                    name="capacity"
                    min="1"
                    step="1"
                    placeholder="Leave blank for unlimited"
                    value={form.capacity}
                    onChange={handleChange}
                  />
                </label>

<div className="aw-field aw-field-full">
  <label htmlFor="banner-upload">Workshop banner image</label>

  <input
    id="banner-upload"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={(event) => {
      const file = event.target.files?.[0];

      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        setError("Banner image must be 5 MB or smaller.");
        event.target.value = "";
        return;
      }

      setError("");
      setSelectedBanner(file);
    }}
  />

  <small>JPG, PNG or WebP. Maximum size: 5 MB.</small>
</div>

{bannerPreview && (
  <div className="aw-banner-preview">
    <span>Banner preview</span>

    <img
      src={
        bannerPreview.startsWith("blob:")
          || bannerPreview.startsWith("http")
          ? bannerPreview
          : `http://localhost:5000${bannerPreview.startsWith("/") ? "" : "/"}${bannerPreview}`
      }
      alt="Workshop banner preview"
    />

    <button
      type="button"
      className="aw-secondary-button"
      onClick={() => {
        setSelectedBanner(null);
        setForm((current) => ({
          ...current,
          banner_image: "",
        }));
      }}
    >
      Remove banner
    </button>
  </div>
)}


                {!editingId && (
                  <label className="aw-field">
                    Initial status
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="aw-modal-actions">
                <button
                  type="button"
                  className="aw-secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Close
                </button>

                <button
                  type="submit"
                  className="aw-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Workshop"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
