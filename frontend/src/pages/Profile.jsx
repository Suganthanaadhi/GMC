import { useEffect, useState } from "react";
import { UserRound, Mail, Phone, Save, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "./Profile.css";

function Profile() {
  const { user, refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [membershipState, setMembershipState] = useState("loading");

useEffect(() => {
  const loadMembership = async () => {
    try {
      const response = await api.get("/membership/me");

      setMembershipState(
        response.data.membershipState || "not_applied"
      );
    } catch (error) {
      console.error("Unable to load membership status:", error);
      setMembershipState("unavailable");
    }
  };

  loadMembership();
}, []);

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const getMembershipLabel = () => {
  const labels = {
    loading: "Checking membership...",
    unavailable: "Status unavailable",
    not_applied: "Registered User",
    submitted: "Application Submitted",
    under_review: "Application Under Review",
    approved: "Application Approved",
    active: "Active Club Member",
    expired: "Membership Expired",
    rejected: "Application Rejected",
    pending: "Membership Pending",
    suspended: "Membership Suspended",
    cancelled: "Membership Cancelled",
  };

  return labels[membershipState] || "Registered User";
};

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const full_name = formData.full_name.trim();
    const phone = formData.phone.trim();

    if (full_name.length < 2 || full_name.length > 100) {
      setError("Full name must contain between 2 and 100 characters.");
      return;
    }

    if (phone && !/^\+?[1-9]\d{9,14}$/.test(phone)) {
      setError("Enter a valid mobile number with country code.");
      return;
    }

    setLoading(true);

    try {
      await api.put("/auth/profile", {
        full_name,
        phone: phone || null,
      });

      await refreshUser();

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const initial =
    user?.full_name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <main className="profile-page">
      <div className="profile-container">

        <div className="profile-page-heading">
          <span className="section-kicker">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>
            Manage your personal information and keep your account details
            up to date.
          </p>
        </div>

        <section className="profile-overview">
          <div className="profile-large-avatar">
            {initial}
          </div>

          <div className="profile-overview-info">
            <h2>{user?.full_name || "User"}</h2>
            <p>{user?.email}</p>
            <span className="profile-role">
  <ShieldCheck size={14} />
  {user?.role === "admin"
    ? "Administrator"
    : getMembershipLabel()}
</span>
          </div>
        </section>

        <section className="profile-form-card">
          <div className="profile-card-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Update the details associated with your account.</p>
            </div>
            <UserRound size={22} />
          </div>

          {error && (
            <div className="profile-message profile-error">
              {error}
            </div>
          )}

          {success && (
            <div className="profile-message profile-success">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="profile-field">
              <label htmlFor="full_name">Full name</label>
              <div className="profile-input-wrapper">
                <UserRound size={18} />
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="email">Email address</label>
              <div className="profile-input-wrapper profile-readonly">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  value={user?.email || ""}
                  readOnly
                />
                <span className="profile-verified">Registered</span>
              </div>
              <small>
                Email changes will require a separate verification process.
              </small>
            </div>

            <div className="profile-field">
              <label htmlFor="phone">Mobile number</label>
              <div className="profile-input-wrapper">
                <Phone size={18} />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+919876543210"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
              <small>
                Include your country code, for example +91.
              </small>
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-save-button"
                disabled={loading}
              >
                <Save size={17} />
                {loading ? "Saving changes..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        <section className="profile-security-card">
          <div className="profile-security-icon">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h3>Account security</h3>
            <p>
              Your account is protected by Global Minds Club authentication.
              Additional security settings can be managed here in a future
              update.
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}

export default Profile;