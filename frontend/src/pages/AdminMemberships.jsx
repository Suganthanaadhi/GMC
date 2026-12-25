import { useEffect, useState } from "react";
import { RefreshCw, Search, Eye, Plus, Pencil, X } from "lucide-react";
import api from "../services/api";
import "./AdminMemberships.css";

const APPLICATION_STATUSES = ["submitted", "under_review", "approved", "rejected"];
const EMPTY_PLAN = { name: "", duration_months: 12, price: "", unlimited_forum_credits: true, is_active: true };
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const prettyDate = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function AdminMemberships() {
  const [tab, setTab] = useState("applications");
  const [applications, setApplications] = useState([]);
  const [plans, setPlans] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);
  const [planModal, setPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);

  const loadApplications = async () => {
    setLoading(true); setError("");
    try {
      const params = { page, limit: 10 };
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get("/admin/membership-applications", { params });
      setApplications(Array.isArray(data.applications) ? data.applications : []);
      setPagination(data.pagination || { total: 0, totalPages: 1 });
    } catch (err) { setError(err.response?.data?.message || "Unable to load membership applications."); }
    finally { setLoading(false); }
  };

  const loadPlans = async () => {
    setLoading(true); setError("");
    try {
      const { data } = await api.get("/admin/membership-plans");
      setPlans(Array.isArray(data.plans) ? data.plans : []);
    } catch (err) { setError(err.response?.data?.message || "Unable to load membership plans."); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (tab === "applications") loadApplications(); }, [tab, page, status]);
  useEffect(() => { if (tab === "plans") loadPlans(); }, [tab]);
  useEffect(() => {
    if (tab !== "applications") return;
    const timer = setTimeout(() => { if (page === 1) loadApplications(); else setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const changeApplicationStatus = async (application, nextStatus) => {
    if (!window.confirm(`Change this application status to ${nextStatus.replace("_", " ")}?`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await api.patch(`/admin/membership-applications/${application.id}/status`, { status: nextStatus });
      setNotice("Application status updated. Payment and membership activation were not changed.");
      setSelected(null); await loadApplications();
    } catch (err) { setError(err.response?.data?.message || "Unable to update application."); }
    finally { setSaving(false); }
  };

  const openCreatePlan = () => { setEditingPlan(null); setPlanForm({ ...EMPTY_PLAN }); setPlanModal(true); };
  const openEditPlan = (plan) => {
    setEditingPlan(plan.id);
    setPlanForm({ name: plan.name, duration_months: plan.duration_months, price: String(plan.price), unlimited_forum_credits: plan.unlimited_forum_credits, is_active: plan.is_active });
    setPlanModal(true);
  };
  const savePlan = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const payload = { ...planForm, duration_months: Number(planForm.duration_months), price: Number(planForm.price) };
      if (editingPlan) await api.put(`/admin/membership-plans/${editingPlan}`, payload);
      else await api.post("/admin/membership-plans", payload);
      setPlanModal(false); setNotice(editingPlan ? "Membership plan updated." : "Membership plan created."); await loadPlans();
    } catch (err) { setError(err.response?.data?.message || "Unable to save membership plan."); }
    finally { setSaving(false); }
  };

  return <section className="admin-memberships">
    <div className="admin-memberships-heading">
      <div><span className="admin-eyebrow">MEMBERSHIP OPERATIONS</span><h1>Membership management</h1><p>Review applications, inspect payment records and maintain membership plans.</p></div>
      <button className="admin-refresh-button" onClick={() => tab === "applications" ? loadApplications() : loadPlans()} disabled={loading}><RefreshCw size={16} /> Refresh</button>
    </div>
    <div className="admin-membership-tabs">
      <button className={tab === "applications" ? "active" : ""} onClick={() => { setTab("applications"); setPage(1); }}>Applications</button>
      <button className={tab === "plans" ? "active" : ""} onClick={() => setTab("plans")}>Membership plans</button>
    </div>
    {notice && <div className="admin-membership-notice">{notice}</div>}
    {error && <div className="admin-membership-error">{error}</div>}

    {tab === "applications" ? <>
      <div className="admin-membership-toolbar">
        <label className="admin-membership-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search applicant name or email" /></label>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter applications by status"><option value="">All statuses</option>{APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
      </div>
      <div className="admin-membership-summary">{pagination.total || 0} application records</div>
      {loading ? <div className="admin-membership-empty">Loading applications…</div> : applications.length === 0 ? <div className="admin-membership-empty">No membership applications found.</div> :
        <div className="admin-membership-table-wrap"><table className="admin-membership-table"><thead><tr><th>Applicant</th><th>Plan</th><th>Submitted</th><th>Application</th><th>Payment</th><th /></tr></thead><tbody>
          {applications.map((app) => <tr key={app.id}><td><strong>{app.full_name}</strong><small>{app.email}</small></td><td>{app.plan_name}<small>{app.duration_months} months · {money(app.plan_price)}</small></td><td>{prettyDate(app.created_at)}</td><td><span className={`membership-status status-${app.status}`}>{app.status.replace("_", " ")}</span></td><td>{(app.payments || []).length ? <span className="membership-payment-label">{app.payments.some((p) => p.status === "paid") ? "Paid" : app.payments[0].status}</span> : "No payment"}</td><td><button className="membership-view-button" onClick={() => setSelected(app)}><Eye size={15} /> Review</button></td></tr>)}
        </tbody></table></div>}
      {!loading && pagination.totalPages > 1 && <div className="admin-membership-pagination"><button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button><span>Page {page} of {pagination.totalPages}</span><button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button></div>}
    </> : <>
      <div className="admin-membership-plans-head"><div><h2>Available plans</h2><p>Inactive plans remain available for historical application records.</p></div><button className="admin-primary-button" onClick={openCreatePlan}><Plus size={16} /> Add plan</button></div>
      {loading ? <div className="admin-membership-empty">Loading plans…</div> : <div className="admin-plan-grid">{plans.map((plan) => <article className={`admin-plan-card ${!plan.is_active ? "inactive" : ""}`} key={plan.id}><div className="admin-plan-top"><span className={plan.is_active ? "plan-active" : "plan-inactive"}>{plan.is_active ? "Active" : "Inactive"}</span><button onClick={() => openEditPlan(plan)} aria-label={`Edit ${plan.name}`}><Pencil size={16} /></button></div><h3>{plan.name}</h3><div className="admin-plan-price">{money(plan.price)}<small> / {plan.duration_months} months</small></div><p>{plan.unlimited_forum_credits ? "Unlimited forum credits" : "Standard forum credits"}</p><small className="admin-plan-created">Created {prettyDate(plan.created_at)}</small></article>)}</div>}
    </>}

    {selected && <div className="admin-membership-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><section className="admin-membership-drawer"><div className="admin-drawer-heading"><div><span className="admin-eyebrow">APPLICATION REVIEW</span><h2>{selected.full_name}</h2><p>{selected.email} · {selected.phone || "No phone provided"}</p></div><button onClick={() => setSelected(null)} aria-label="Close details"><X /></button></div><div className="admin-app-detail-grid"><div><small>Selected plan</small><strong>{selected.plan_name}</strong></div><div><small>Plan price</small><strong>{money(selected.plan_price)}</strong></div><div><small>Submitted</small><strong>{prettyDate(selected.created_at)}</strong></div><div><small>Current status</small><strong>{selected.status.replace("_", " ")}</strong></div></div><h3>Application information</h3><div className="admin-app-data">{Object.entries(selected.application_data || {}).map(([key, value]) => <div key={key}><small>{key.replace(/([A-Z])/g, " $1").replaceAll("_", " ")}</small><strong>{Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? "—")}</strong></div>)}</div><h3>Payment history</h3>{(selected.payments || []).length ? selected.payments.map((payment) => <div className="admin-app-payment" key={payment.id}><div><strong>{money(payment.amount)} {payment.currency}</strong><small>{payment.provider || "Payment provider not recorded"} · {prettyDate(payment.created_at)}</small></div><span>{payment.status}</span></div>) : <p className="admin-app-no-payment">No payment records are linked to this application.</p>}<div className="admin-app-review-actions"><label>Update application status<select value={selected.status} disabled={saving} onChange={(e) => changeApplicationStatus(selected, e.target.value)}>{APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></label><p>Changing this status does not modify payment status or activate a membership.</p></div></section></div>}

    {planModal && <div className="admin-membership-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setPlanModal(false); }}><form className="admin-plan-modal" onSubmit={savePlan}><div className="admin-drawer-heading"><div><span className="admin-eyebrow">PLAN CONFIGURATION</span><h2>{editingPlan ? "Edit membership plan" : "Create membership plan"}</h2></div><button type="button" onClick={() => setPlanModal(false)} aria-label="Close"><X /></button></div><label>Plan name<input required maxLength="150" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} /></label><div className="admin-plan-form-grid"><label>Duration (months)<input type="number" min="1" step="1" required value={planForm.duration_months} onChange={(e) => setPlanForm({ ...planForm, duration_months: e.target.value })} /></label><label>Price (INR)<input type="number" min="0" max="99999999.99" step="0.01" required value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} /></label></div><label className="admin-plan-check"><input type="checkbox" checked={planForm.unlimited_forum_credits} onChange={(e) => setPlanForm({ ...planForm, unlimited_forum_credits: e.target.checked })} /> Unlimited forum credits</label><label className="admin-plan-check"><input type="checkbox" checked={planForm.is_active} onChange={(e) => setPlanForm({ ...planForm, is_active: e.target.checked })} /> Plan is active</label><button className="admin-primary-button admin-save-plan" disabled={saving}>{saving ? "Saving…" : editingPlan ? "Save changes" : "Create plan"}</button></form></div>}
  </section>;
}
