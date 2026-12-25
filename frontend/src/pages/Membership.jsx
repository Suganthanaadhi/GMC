import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  UserRound,
  GraduationCap,
  Lightbulb,
  Info,
  Menu,
  X,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import "./Membership.css";

const interestOptions = [
  "Artificial Intelligence & Machine Learning",
  "Web Development",
  "Mobile App Development",
  "Internet of Things",
  "Robotics & Automation",
  "Cybersecurity",
  "Cloud Computing",
  "Data Science",
  "Electronics & Embedded Systems",
  "Other",
];

function MembershipNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="navbar-container">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img src="/images/club-logo.png" alt="Global Minds Club logo" />
          <span>
            GLOBAL MINDS
            <small>CLUB</small>
          </span>
        </Link>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          <Link to="/" onClick={closeMenu}>Home</Link>
          <Link to="/forum" onClick={closeMenu}>Forum</Link>
          <Link to="/workshops" onClick={closeMenu}>Workshops</Link>
          <Link to="/dashboard" onClick={closeMenu}>Dashboard</Link>
        </div>
      </nav>
    </header>
  );
}

function Membership() {
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    mobile: user?.mobile || "",
    dateOfBirth: "",
    gender: "",
    city: "",
    state: "",
    organization: "",
    occupation: "",
    department: "",
    interests: [],
    otherInterest: "",
    skills: "",
    motivation: "",
    termsAccepted: false,
  });

  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setNotice("");
  };

  const handleInterestChange = (interest) => {
    setFormData((previous) => ({
      ...previous,
      interests: previous.interests.includes(interest)
        ? previous.interests.filter((item) => item !== interest)
        : [...previous.interests, interest],
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Please enter your full name.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.mobile.trim()) {
      newErrors.mobile = "Please enter your mobile number.";
    } else if (!/^[0-9+\-\s()]{8,15}$/.test(formData.mobile)) {
      newErrors.mobile = "Please enter a valid mobile number.";
    }

    if (!formData.city.trim()) {
      newErrors.city = "Please enter your city.";
    }

    if (!formData.state.trim()) {
      newErrors.state = "Please enter your state.";
    }

    if (!formData.interests.length) {
      newErrors.interests = "Select at least one area of interest.";
    }

    if (!formData.motivation.trim()) {
      newErrors.motivation = "Please tell us why you want to join.";
    }

    if (!formData.termsAccepted) {
      newErrors.termsAccepted = "Please accept the terms to continue.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) {
      setNotice("");
      return;
    }

    // Temporary behaviour until membership payment integration is ready.
    setNotice("Payment integration coming soon.");
  };

  return (
    <div className="membership-page">
      <MembershipNavbar />

      <main>
        <section className="membership-form-hero">
          <div className="container">
            <Link to="/" className="membership-back-link">
              <ArrowLeft size={17} />
              Back to home
            </Link>

            <motion.div
              className="membership-form-heading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="section-kicker">
                GLOBAL MINDS / MEMBERSHIP
              </span>

              <h1>
                Become a part of
                <br />
                <span>something bigger.</span>
              </h1>

              <p>
                Join a community of curious minds, exchange ideas,
                explore technology and grow together.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="membership-form-section">
          <div className="container membership-form-container">
            <div className="membership-form-intro">
              <div className="membership-form-icon">
                <UserRound size={23} />
              </div>
              <div>
                <h2>Membership application</h2>
                <p>
                  Complete the details below to apply for Global Minds Club
                  membership.
                </p>
              </div>
            </div>

            <form className="membership-form" onSubmit={handleSubmit}>
              {/* PERSONAL INFORMATION */}
              <div className="membership-form-section-title">
                <UserRound size={20} />
                <div>
                  <h3>Personal information</h3>
                  <p>Tell us a little about yourself.</p>
                </div>
              </div>

              <div className="membership-fields-grid">
                <div className="membership-field">
                  <label htmlFor="fullName">Full name *</label>
                  <input
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={updateField}
                    placeholder="Enter your full name"
                  />
                  {errors.fullName && (
                    <small className="membership-field-error">
                      {errors.fullName}
                    </small>
                  )}
                </div>

                <div className="membership-field">
                  <label htmlFor="email">Email address *</label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                  />
                  {errors.email && (
                    <small className="membership-field-error">
                      {errors.email}
                    </small>
                  )}
                </div>

                <div className="membership-field">
                  <label htmlFor="mobile">Mobile number *</label>
                  <input
                    id="mobile"
                    name="mobile"
                    value={formData.mobile}
                    onChange={updateField}
                    placeholder="Enter mobile number"
                  />
                  {errors.mobile && (
                    <small className="membership-field-error">
                      {errors.mobile}
                    </small>
                  )}
                </div>

                <div className="membership-field">
                  <label htmlFor="dateOfBirth">Date of birth</label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={updateField}
                  />
                </div>

                <div className="membership-field">
                  <label htmlFor="gender">Gender (optional)</label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={updateField}
                  >
                    <option value="">Prefer not to say</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="non_binary">Non-binary</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="membership-form-divider" />

              {/* ACADEMIC / PROFESSIONAL INFORMATION */}
              <div className="membership-form-section-title">
                <GraduationCap size={21} />
                <div>
                  <h3>Academic / Professional information</h3>
                  <p>
                    Share your current institution or professional background.
                  </p>
                </div>
              </div>

              <div className="membership-fields-grid">
                <div className="membership-field">
                  <label htmlFor="organization">
                    College / Institution / Company
                  </label>
                  <input
                    id="organization"
                    name="organization"
                    value={formData.organization}
                    onChange={updateField}
                    placeholder="Enter institution or company"
                  />
                </div>

                <div className="membership-field">
                  <label htmlFor="occupation">
                    Current status
                  </label>
                  <select
                    id="occupation"
                    name="occupation"
                    value={formData.occupation}
                    onChange={updateField}
                  >
                    <option value="">Select your status</option>
                    <option value="school_student">School student</option>
                    <option value="college_student">College student</option>
                    <option value="working_professional">
                      Working professional
                    </option>
                    <option value="self_employed">Self-employed</option>
                    <option value="researcher">Researcher</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="membership-field">
                  <label htmlFor="department">
                    Department / Specialisation
                  </label>
                  <input
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={updateField}
                    placeholder="e.g. Computer Science, ECE, Marketing"
                  />
                </div>

                <div className="membership-field">
                  <label htmlFor="city">City *</label>
                  <input
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={updateField}
                    placeholder="Enter your city"
                  />
                  {errors.city && (
                    <small className="membership-field-error">
                      {errors.city}
                    </small>
                  )}
                </div>

                <div className="membership-field">
                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    name="state"
                    value={formData.state}
                    onChange={updateField}
                    placeholder="Enter your state"
                  />
                  {errors.state && (
                    <small className="membership-field-error">
                      {errors.state}
                    </small>
                  )}
                </div>
              </div>

              <div className="membership-form-divider" />

              {/* INTERESTS AND GOALS */}
              <div className="membership-form-section-title">
                <Lightbulb size={21} />
                <div>
                  <h3>Interests and goals</h3>
                  <p>
                    Help us understand what you enjoy learning and creating.
                  </p>
                </div>
              </div>

              <div className="membership-field membership-interests-field">
                <label>Areas of interest *</label>
                <p className="membership-field-hint">
                  Select all areas that interest you.
                </p>

                <div className="membership-interest-grid">
                  {interestOptions.map((interest) => (
                    <label
                      className={`membership-interest-option ${
                        formData.interests.includes(interest)
                          ? "selected"
                          : ""
                      }`}
                      key={interest}
                    >
                      <input
                        type="checkbox"
                        checked={formData.interests.includes(interest)}
                        onChange={() => handleInterestChange(interest)}
                      />
                      <span>{interest}</span>
                    </label>
                  ))}
                </div>

                {errors.interests && (
                  <small className="membership-field-error">
                    {errors.interests}
                  </small>
                )}
              </div>

              {formData.interests.includes("Other") && (
                <div className="membership-field membership-other-interest">
                  <label htmlFor="otherInterest">
                    Other area of interest
                  </label>
                  <input
                    id="otherInterest"
                    name="otherInterest"
                    value={formData.otherInterest}
                    onChange={updateField}
                    placeholder="Tell us your area of interest"
                  />
                </div>
              )}

              <div className="membership-field">
                <label htmlFor="skills">
                  Skills and experience
                </label>
                <textarea
                  id="skills"
                  name="skills"
                  rows="3"
                  value={formData.skills}
                  onChange={updateField}
                  placeholder="Tell us about your skills, projects or experience..."
                />
              </div>

              <div className="membership-field">
                <label htmlFor="motivation">
                  Why do you want to join Global Minds Club? *
                </label>
                <textarea
                  id="motivation"
                  name="motivation"
                  rows="4"
                  value={formData.motivation}
                  onChange={updateField}
                  placeholder="Share what you hope to learn, contribute or achieve..."
                />
                {errors.motivation && (
                  <small className="membership-field-error">
                    {errors.motivation}
                  </small>
                )}
              </div>

              <div className="membership-form-divider" />

              {/* TERMS */}
              <label className="membership-terms">
                <input
                  type="checkbox"
                  name="termsAccepted"
                  checked={formData.termsAccepted}
                  onChange={updateField}
                />
                <span>
                  I confirm that the information provided is accurate and
                  agree to follow the Global Minds Club community guidelines.
                </span>
              </label>

              {errors.termsAccepted && (
                <small className="membership-field-error">
                  {errors.termsAccepted}
                </small>
              )}

              {notice && (
                <div className="membership-form-notice" role="status">
                  <Info size={19} />
                  <span>{notice}</span>
                </div>
              )}

              <div className="membership-form-actions">
                <Link to="/" className="membership-cancel-button">
                  Cancel
                </Link>

                <button type="submit" className="membership-submit-button">
                  Make Payment
                  <ArrowUpRight size={18} />
                </button>
              </div>

              <p className="membership-form-footnote">
                Payment gateway integration is coming soon. You will be able
                to complete your membership payment once it becomes available.
              </p>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-main">
          <Link to="/" className="brand footer-brand">
            <img src="/images/club-logo.png" alt="Global Minds Club logo" />
            <span>
              GLOBAL MINDS
              <small>CLUB</small>
            </span>
          </Link>

          <p>
            Connecting minds. Sharing knowledge.
            <br />
            Creating possibilities.
          </p>

          <Link to="/" className="back-to-top">
            Back to home <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Global Minds Club.</span>
          <span>Built for curious minds.</span>
        </div>
      </footer>
    </div>
  );
}

export default Membership;