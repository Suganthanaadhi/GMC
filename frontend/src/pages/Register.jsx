
import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, UserPlus } from "lucide-react";
import { useAuth } from "../context/useAuth";
import GoogleSignInButton from "../components/GoogleSignInButton";

function Register() {
  const navigate = useNavigate();
  const { register, googleLogin } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleGoogleSuccess = useCallback(async (credential) => {
    setError("");
    await googleLogin(credential);
    navigate("/dashboard");
  }, [googleLogin, navigate]);

  const handleGoogleError = useCallback((message) => {
    setError(message);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    const phone = formData.phone.trim();

    if (phone && !/^\+?[1-9]\d{9,14}$/.test(phone)) {
      setError("Enter a valid mobile number with country code.");
      return;
    }

    setLoading(true);

    try {
      const response = await register({
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        phone: phone || null,
        password: formData.password,
      });

      setSuccess(response.message);

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <img src="/images/club-logo.png" alt="Global Minds Club" />
          <span>
            GLOBAL MINDS
            <small>CLUB</small>
          </span>
        </Link>

        <div className="auth-heading">
          <div className="auth-icon">
            <UserPlus size={24} />
          </div>

          <span className="section-kicker">JOIN OUR COMMUNITY</span>

          <h1>Create your account</h1>

          <p>
            Connect with curious minds, share knowledge and grow together.
          </p>
        </div>

        {error && (
          <div className="auth-alert auth-error">{error}</div>
        )}

        {success && (
          <div className="auth-alert auth-success">{success}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="full_name">Full name</label>
            <input
              id="full_name"
              type="text"
              name="full_name"
              placeholder="Enter your full name"
              value={formData.full_name}
              onChange={handleChange}
              minLength={2}
              maxLength={100}
              autoComplete="name"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              maxLength={150}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="phone">Mobile number (optional)</label>
            <input
              id="phone"
              type="tel"
              name="phone"
              placeholder="+919876543210"
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
            />
            <small>
              Include your country code if you provide a number.
            </small>
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <div className="auth-password">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="confirmPassword">Confirm password</label>

            <div className="auth-password">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <GoogleSignInButton
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
        />

        <div className="auth-footer">
          Already have an account?
          <Link to="/login"> Sign in</Link>
        </div>

        <Link to="/" className="auth-home-link">
          Back to homepage
        </Link>
      </div>
    </div>
  );
}

export default Register;