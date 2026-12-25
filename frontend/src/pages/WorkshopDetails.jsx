import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  Ticket,
  Image as ImageIcon,
  Menu,
  X,
} from "lucide-react";

import api, { API_ORIGIN } from "../services/api";
import "./WorkshopDetails.css";


// Format date
const formatDate = (date) => {
  if (!date) return "To be announced";

  return new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Format time
const formatTime = (date) => {
  if (!date) return "To be announced";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Format image URL
const getImageUrl = (path) => {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const local = path.startsWith("/") ? path : `/${path}`;
  // Uploads live on the API server; other paths are frontend assets.
  return local.startsWith("/uploads/") ? `${API_ORIGIN}${local}` : local;
};

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

// Navbar
function WorkshopDetailsNavbar() {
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
          <Link to="/" onClick={closeMenu}>
            Home
          </Link>

          <Link to="/forum" onClick={closeMenu}>
            Forum
          </Link>

          <Link
            to="/workshops"
            className="workshop-nav-active"
            onClick={closeMenu}
          >
            Workshops
          </Link>

          <Link to="/#membership" onClick={closeMenu}>
            Membership
          </Link>

          <Link
            to="/login"
            className="btn btn-outline-primary"
            onClick={closeMenu}
          >
            Login
          </Link>
        </div>
      </nav>
    </header>
  );
}

function WorkshopDetails() {
  const { id } = useParams();

  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

const [isProcessing, setIsProcessing] = useState(false);
const [paymentMessage, setPaymentMessage] = useState("");
const [paymentSuccess, setPaymentSuccess] = useState(false);
  // Fetch selected workshop
  useEffect(() => {
    const fetchWorkshopDetails = async () => {
      try {
        setLoading(true);
        setError("");
        setWorkshop(null);

        const response = await api.get(`/workshops/${id}`);

        setWorkshop(response.data.workshop);
      } catch (err) {
        console.error("Failed to load workshop details:", err);

        setError(
          err.response?.status === 404
            ? "The workshop you're looking for could not be found."
            : "Unable to load workshop details. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchWorkshopDetails();
    }
  }, [id]);

  // Get the official portrait poster
  const poster = workshop?.media?.find(
    (item) => item.media_type === "image"
  );

  const fee = Number(workshop?.registration_fee || 0);
  const handleRegistration = async () => {
  if (isProcessing) return;

  try {
    setIsProcessing(true);
    setPaymentMessage("");
    setPaymentSuccess(false);

    // Load Razorpay Checkout
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      throw new Error(
        "Unable to load Razorpay Checkout. Please check your internet connection."
      );
    }

    // Step 1: Create order through backend
    const orderResponse = await api.post(
      `/workshops/${id}/create-order`
    );

    const {
      order,
      keyId,
      workshopTitle,
    } = orderResponse.data;

    // Step 2: Open Razorpay Checkout
    const options = {
      key: keyId,
      amount: order.amount,
      currency: order.currency,
      name: "Global Minds Club",
      description: workshopTitle,
      order_id: order.id,

      theme: {
        color: "#17243A",
      },

      modal: {
        ondismiss: () => {
          setIsProcessing(false);
          setPaymentMessage(
            "Payment window closed. Your registration is still pending."
          );
        },
      },

      // Step 3: Verify payment on backend
      handler: async (response) => {
        try {
          const verificationResponse = await api.post(
            "/workshops/verify-payment",
            {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }
          );

          if (verificationResponse.data.success) {
            setPaymentSuccess(true);
            setPaymentMessage(
              "Payment successful! Your workshop registration is confirmed."
            );

            // Refresh workshop seat availability
            const updatedWorkshop = await api.get(
              `/workshops/${id}`
            );

            setWorkshop(updatedWorkshop.data.workshop);
          }
        } catch (error) {
          console.error("Payment verification error:", error);

          setPaymentMessage(
            "Payment was submitted, but verification is pending. Please do not pay again. Contact the administrator with your payment details."
          );
        } finally {
          setIsProcessing(false);
        }
      },
    };

    const razorpayInstance = new window.Razorpay(options);

    razorpayInstance.on("payment.failed", (response) => {
      console.error("Razorpay payment failed:", response.error);

      setPaymentMessage(
        response.error?.description ||
        "Payment failed. Please try again."
      );

      setIsProcessing(false);
    });

    razorpayInstance.open();

  } catch (error) {
    console.error("Workshop registration error:", error);

    if (error.response?.status === 401) {
      setPaymentMessage("Please log in to register for this workshop.");
      navigate("/login");
    } else {
      setPaymentMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to start registration. Please try again."
      );
    }

    setIsProcessing(false);
  }
};
  return (
    <div className="workshops-page workshop-details-page">
      <WorkshopDetailsNavbar />

      <main>
        {/* BACK NAVIGATION */}
        <section className="workshop-details-top">
          <div className="container">
            <Link to="/workshops" className="workshop-back-link">
              <ArrowLeft size={17} />
              Back to workshops
            </Link>
          </div>
        </section>

        {/* LOADING */}
        {loading && (
          <section className="workshop-details-message">
            <div className="container">
              <div className="workshop-loading">
                <div className="workshop-loader" />
                <p>Loading workshop details...</p>
              </div>
            </div>
          </section>
        )}

        {/* ERROR */}
        {!loading && error && (
          <section className="workshop-details-message">
            <div className="container">
              <div className="workshop-error">
                <CalendarDays size={35} />
                <h2>Workshop unavailable</h2>
                <p>{error}</p>

                <Link to="/workshops" className="workshop-details-button">
                  Explore other workshops
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* WORKSHOP CONTENT */}
        {!loading && !error && workshop && (
          <section className="workshop-details-main">
            <div className="container">

              {/* WORKSHOP DESCRIPTION AND INFORMATION */}
              <div className="workshop-details-layout">

                <motion.div
                  className="workshop-details-content"
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                >
                  <span className="workshop-details-kicker">
                    <span />
                    GLOBAL MINDS / LEARNING EXPERIENCE
                  </span>

                  <h1>{workshop.title}</h1>

                  <p className="workshop-details-description">
                    {workshop.description ||
                      "More details about this workshop will be announced soon."}
                  </p>

                  {/* WORKSHOP INFORMATION */}
                  <div className="workshop-info-grid">

                    <div className="workshop-info-item">
                      <div className="workshop-info-icon">
                        <CalendarDays size={21} />
                      </div>

                      <div>
                        <span>DATE</span>
                        <h3>{formatDate(workshop.start_at)}</h3>
                      </div>
                    </div>

                    <div className="workshop-info-item">
                      <div className="workshop-info-icon">
                        <Clock3 size={21} />
                      </div>

                      <div>
                        <span>TIME</span>
                        <h3>
                          {formatTime(workshop.start_at)}
                          {workshop.end_at &&
                            ` - ${formatTime(workshop.end_at)}`}
                        </h3>
                      </div>
                    </div>

                    <div className="workshop-info-item">
                      <div className="workshop-info-icon">
                        <MapPin size={21} />
                      </div>

                      <div>
                        <span>VENUE</span>
                        <h3>
                          {workshop.venue || "To be announced"}
                        </h3>
                      </div>
                    </div>

                    <div className="workshop-info-item">
                      <div className="workshop-info-icon">
                        <Users size={21} />
                      </div>

                      <div>
                        <span>RESOURCE PERSON</span>
                        <h3>
                          {workshop.resource_person || "To be announced"}
                        </h3>
                      </div>
                    </div>

                  </div>
                </motion.div>

              </div>

{/* POSTER LEFT + REGISTRATION RIGHT */}
<div className="workshop-poster-registration-layout">

  {/* LEFT SIDE - POSTER */}
  <motion.div
    className="workshop-poster-section"
    initial={{ opacity: 0, y: 25 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.15 }}
  >
    {poster ? (
      <img
        className="workshop-poster-image"
        src={getImageUrl(poster.file_path)}
        alt={`${workshop.title} poster`}
      />
    ) : (
      <div className="workshop-no-poster">
        <ImageIcon size={35} />
        <p>Workshop poster not available</p>
      </div>
    )}
  </motion.div>

  {/* RIGHT SIDE - REGISTRATION CARD */}
  <motion.aside
    className="workshop-registration-card"
    initial={{ opacity: 0, x: 25 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.6, delay: 0.2 }}
  >
    <span className="registration-card-kicker">
      WORKSHOP REGISTRATION
    </span>

    <h2>Be part of the experience.</h2>

    <div className="registration-price">
      <span>Registration Fee</span>
      <strong>
        {fee === 0 ? "FREE" : `₹${fee.toFixed(2)}`}
      </strong>
    </div>

    <div className="registration-card-divider" />

    <div className="registration-card-detail">
      <Ticket size={18} />
      <span>
        {workshop.capacity
          ? `${workshop.available_seats ?? 0} seats available`
          : "Open for registration"}
      </span>
    </div>

    <div className="registration-card-detail">
      <CalendarDays size={18} />
      <span>{formatDate(workshop.start_at)}</span>
    </div>

    <button
  type="button"
  className="workshop-register-button"
  onClick={handleRegistration}
  disabled={
    isProcessing ||
    (workshop.capacity !== null &&
      workshop.available_seats <= 0)
  }
>
  {isProcessing
    ? "Processing..."
    : workshop.capacity !== null &&
      workshop.available_seats <= 0
    ? "Workshop Fully Booked"
    : "Register Now"}

  {!isProcessing && <ArrowUpRight size={17} />}
</button>

{paymentMessage && (
  <div
    className={`payment-feedback ${
      paymentSuccess ? "payment-success" : "payment-error"
    }`}
    role="status"
  >
    {paymentMessage}
  </div>
)}

    <p className="registration-note">
  Secure your place by completing the payment through
  Razorpay. Your registration will be confirmed after
  successful payment verification.
</p>
  </motion.aside>

</div>

            </div>
          </section>
        )}
      </main>

      {/* FOOTER */}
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

          <Link to="/workshops" className="back-to-top">
            All workshops <ArrowUpRight size={17} />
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

export default WorkshopDetails;