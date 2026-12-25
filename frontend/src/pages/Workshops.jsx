
import { useState, useEffect } from "react";
import api, { API_ORIGIN } from "../services/api";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  Menu,
  X,
  Lightbulb,
  Users,
  Sparkles,
} from "lucide-react";
import "./Workshops.css";

// Format workshop date
const formatDate = (date) => {
  if (!date) return "Date to be announced";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Format workshop time
const formatTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Format image paths returned by the backend
const getImageUrl = (path) => {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const local = path.startsWith("/") ? path : `/${path}`;
  // Uploads live on the API server; other paths are frontend assets.
  return local.startsWith("/uploads/") ? `${API_ORIGIN}${local}` : local;
};

// Navigation
function WorkshopNavbar() {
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
          <Link
            to="/workshops"
            className="workshop-nav-active"
            onClick={closeMenu}
          >
            Workshops
          </Link>
          <Link to="/#membership" onClick={closeMenu}>Membership</Link>
          <Link
            to="/login"
            onClick={closeMenu}
            className="btn btn-outline-primary"
          >
            Login
          </Link>
        </div>
      </nav>
    </header>
  );
}

function Workshops() {
  const [suggestion, setSuggestion] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Workshop data
  const [upcomingWorkshops, setUpcomingWorkshops] = useState([]);
  const [previousWorkshops, setPreviousWorkshops] = useState([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch workshops from backend
  useEffect(() => {
    const fetchWorkshops = async () => {
      try {
        setLoading(true);
        setError("");

        const [upcomingResponse, previousResponse] = await Promise.all([
          api.get("/workshops?type=upcoming"),
          api.get("/workshops?type=previous"),
        ]);

        setUpcomingWorkshops(
          upcomingResponse.data.workshops || []
        );

        setPreviousWorkshops(
          previousResponse.data.workshops || []
        );
      } catch (err) {
        console.error("Failed to fetch workshops:", err);

        setError(
          "Unable to load workshops. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchWorkshops();
  }, []);

  // Topic suggestion UI preview (backend integration pending)
  const handleSuggestion = (e) => {
    e.preventDefault();

    if (!suggestion.trim()) return;

    setSubmitted(true);
    setSuggestion("");
  };

  return (
    <div className="workshops-page">
      <WorkshopNavbar />

      <main>
        {/* HERO */}
        <section className="workshops-hero">
          <div className="workshops-hero-orb orb-one" />
          <div className="workshops-hero-orb orb-two" />

          <div className="container workshops-hero-content">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="workshops-eyebrow">
                <span />
                GLOBAL MINDS / LEARNING EXPERIENCES
              </div>

              <h1>
                Learn. Experiment.
                <br />
                <span>Build what's next.</span>
              </h1>

              <p>
                Go beyond theory. Explore technology, learn from experienced
                minds, exchange ideas and develop skills through practical
                workshops and collaborative experiences.
              </p>

              <div className="workshops-hero-actions">
                <a
                  href="#upcoming-workshops"
                  className="workshops-primary-btn"
                >
                  Explore workshops <ArrowUpRight size={18} />
                </a>

                <a
                  href="#suggest-topic"
                  className="workshops-secondary-btn"
                >
                  Suggest a topic <ArrowRight size={17} />
                </a>
              </div>
            </motion.div>

            <motion.div
              className="workshops-hero-visual"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <div className="workshops-visual-circle circle-outer" />
              <div className="workshops-visual-circle circle-inner" />

              <div className="workshops-visual-center">
                <Sparkles size={43} />
                <span>LEARN BY DOING</span>
              </div>

              <div className="workshops-floating-label label-tech">
                <Lightbulb size={17} /> INNOVATE
              </div>

              <div className="workshops-floating-label label-build">
                <Users size={17} /> COLLABORATE
              </div>

              <div className="workshops-floating-label label-grow">
                <CalendarDays size={17} /> PARTICIPATE
              </div>
            </motion.div>
          </div>
        </section>

        {/* UPCOMING WORKSHOPS */}
        <section
          className="upcoming-workshops-section"
          id="upcoming-workshops"
        >
          <div className="container">
            <div className="workshops-section-heading">
              <div>
                <span className="section-kicker">WHAT'S COMING UP</span>
                <h2>
                  Upcoming <span>workshops.</span>
                </h2>
              </div>

              <p>
                Discover opportunities to learn new skills, explore emerging
                technologies and connect with fellow learners.
              </p>
            </div>

            <div className="upcoming-workshops-grid">
              {loading ? (
                <p>Loading upcoming workshops...</p>
              ) : error ? (
                <p>{error}</p>
              ) : upcomingWorkshops.length === 0 ? (
                <div className="previous-workshops-empty">
                  <div><CalendarDays size={27} /></div>
                  <h3>No upcoming workshops right now.</h3>
                  <p>
                    Stay connected for our next learning experience.
                  </p>
                </div>
              ) : (
                upcomingWorkshops.map((workshop) => (
                  <motion.article
                    className="upcoming-workshop-card"
                    key={workshop.id}
                    whileHover={{ y: -5 }}
                  >
                    <div className="workshop-card-banner">
                      {workshop.banner_image ? (
                        <img
                          src={getImageUrl(workshop.banner_image)}
                          alt={workshop.title}
                          loading="lazy"
                        />
                      ) : (
                        <CalendarDays size={35} />
                      )}
                    </div>

                    <div className="upcoming-workshop-content">
                      <span className="workshop-status">
                        <span /> UPCOMING WORKSHOP
                      </span>

                      <h3>{workshop.title}</h3>

                      <p>{workshop.description}</p>

                      <div className="workshop-details">
                        <span>
                          <CalendarDays size={15} />
                          {formatDate(workshop.start_at)}
                        </span>

                        <span>
                          <Clock3 size={15} />
                          {formatTime(workshop.start_at)}
                        </span>

                        <span>
                          <MapPin size={15} />
                          {workshop.venue || "Venue to be announced"}
                        </span>
                      </div>

                      <div className="workshop-card-footer">
                        <span>
                          {Number(workshop.registration_fee) === 0
                            ? "Free"
                            : `₹${workshop.registration_fee}`}
                        </span>

                        <Link to={`/workshops/${workshop.id}`}>
                          View details <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))
              )}
            </div>
          </div>
        </section>

        {/* PREVIOUS WORKSHOPS */}
        <section className="previous-workshops-section">
          <div className="container">
            <div className="workshops-section-heading">
              <div>
                <span className="section-kicker">OUR JOURNEY SO FAR</span>
                <h2>
                  Previous <span>experiences.</span>
                </h2>
              </div>

              <p>
                Take a look at the workshops, sessions and experiences
                organized by Global Minds Club.
              </p>
            </div>

            {loading ? (
              <div className="previous-workshops-empty">
                <p>Loading previous workshops...</p>
              </div>
            ) : error ? (
              <div className="previous-workshops-empty">
                <p>{error}</p>
              </div>
            ) : previousWorkshops.length === 0 ? (
              <div className="previous-workshops-empty">
                <div><CalendarDays size={27} /></div>
                <h3>Our workshop gallery is growing.</h3>
                <p>
                  Previous workshop photos, descriptions and resource
                  person details will appear here.
                </p>
              </div>
            ) : (
              <div className="previous-workshops-grid">
                {previousWorkshops.map((workshop) => {
                  const galleryImage = workshop.media?.find(
                    (item) => item.media_type === "image"
                  );

                  const imagePath =
                    galleryImage?.file_path || workshop.banner_image;

                  return (
                    <motion.article
                      key={workshop.id}
                      whileHover={{ y: -5 }}
                    >
                      {imagePath && (
                        <img
                          src={getImageUrl(imagePath)}
                          alt={workshop.title}
                          loading="lazy"
                        />
                      )}

                      <div>
                        <span className="section-kicker">
                          COMPLETED WORKSHOP
                        </span>

                        <h3>{workshop.title}</h3>

                        <p>{workshop.description}</p>

                        <div className="workshop-details">
                          <span>
                            <CalendarDays size={15} />
                            {formatDate(workshop.start_at)}
                          </span>

                          {workshop.resource_person && (
                            <span>
                              <Users size={15} />
                              {workshop.resource_person}
                            </span>
                          )}
                        </div>

                        <Link to={`/workshops/${workshop.id}`}>
                          View experience <ArrowRight size={16} />
                        </Link>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* SUGGEST A TOPIC */}
        <section
          className="suggest-workshop-section"
          id="suggest-topic"
        >
          <div className="container">
            <div className="suggest-workshop-card">
              <div className="suggest-workshop-copy">
                <span className="section-kicker">YOUR IDEA MATTERS</span>

                <h2>
                  What would you
                  <br />
                  like to <span>learn next?</span>
                </h2>

                <p>
                  Have a technology or workshop topic in mind? Share your
                  idea with us and help shape the club's future learning
                  experiences.
                </p>
              </div>

              <form
                className="suggest-workshop-form"
                onSubmit={handleSuggestion}
              >
                <label htmlFor="workshop-suggestion">
                  Suggest a workshop topic
                </label>

                <textarea
                  id="workshop-suggestion"
                  value={suggestion}
                  onChange={(e) => {
                    setSuggestion(e.target.value);
                    setSubmitted(false);
                  }}
                  placeholder="Example: Artificial Intelligence, Robotics, Web Development..."
                  rows="4"
                  required
                />

                {submitted && (
                  <p className="suggestion-feedback">
                    Thanks for sharing your idea! Backend submission
                    integration is still pending.
                  </p>
                )}

                <button type="submit">
                  Submit your idea <ArrowUpRight size={17} />
                </button>
              </form>
            </div>
          </div>
        </section>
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

export default Workshops;