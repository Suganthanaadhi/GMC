import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  Code2,
  Users,
  Rocket,
  CalendarDays,
  MessageCircle,
  GraduationCap,
  Menu,
  X,
  Sparkles,
  MoveUpRight,
  ChevronDown,
LayoutDashboard,
UserRound,
LogOut,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import './App.css'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "./context/useAuth";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Forum from "./pages/Forum";
import QuestionDetails from "./pages/QuestionDetails";
import Workshops from "./pages/Workshops";
import WorkshopDetails from "./pages/WorkshopDetails";
import Membership from "./pages/Membership";
import UserDashboardLayout from "./components/layout/UserDashboardLayout";
import AdminDashboardLayout from "./layouts/AdminDashboardLayout";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import AdminWorkshops from "./pages/AdminWorkshops";
import AdminWorkshopRegistrations from "./pages/AdminWorkshopRegistrations";
import AdminMemberships from "./pages/AdminMemberships";

const activities = [
  {
    icon: Code2,
    number: '01',
    title: 'Technical Community',
    description:
      'Share knowledge, ask questions and learn from people who enjoy solving real-world technical problems.',
    color: 'orange',
    link: 'Explore the forum',
  },
  {
    icon: CalendarDays,
    number: '02',
    title: 'Workshops & Events',
    description:
      'Take part in practical workshops, expert sessions and interactive technical events.',
    color: 'green',
    link: 'Discover workshops',
  },
  {
    icon: Lightbulb,
    number: '03',
    title: 'Ideas & Innovation',
    description:
      'Turn your curiosity into ideas, collaborate with others and explore emerging technologies.',
    color: 'cyan',
    link: 'Explore opportunities',
  },
  {
    icon: Users,
    number: '04',
    title: 'Membership',
    description:
      'Become part of a growing community built around learning, sharing and collaboration.',
    color: 'red',
    link: 'Become a member',
  },
]

const floatingWords = [
  { label: 'INNOVATE', className: 'word-one' },
  { label: 'COLLABORATE', className: 'word-two' },
  { label: 'CREATE', className: 'word-three' },
]


function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { user, isAuthenticated, loading, logout } = useAuth();

  const navigate = useNavigate();
  const profileRef = useRef(null);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  // Close profile dropdown when clicking outside it.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setProfileOpen(false);
      setMenuOpen(false);
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const userInitial =
    user?.full_name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <header className="site-header">
      <nav className="navbar-container">

        <a href="#home" className="brand" onClick={closeMenu}>
          <img
            src="/images/club-logo.png"
            alt="Global Minds Club logo"
          />

          <span>
            GLOBAL MINDS
            <small>CLUB</small>
          </span>
        </a>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`nav-links ${menuOpen ? "nav-open" : ""}`}>

          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#activities" onClick={closeMenu}>Activities</a>

          <Link to="/forum" onClick={closeMenu}>
            Forum
          </Link>

          <Link to="/workshops" onClick={closeMenu}>
            Workshops
          </Link>

          <a href="#community" onClick={closeMenu}>
            Community
          </a>

          {/* Join the club remains visible for everyone. */}
          <Link
            to={isAuthenticated ? "/membership" : "/register"}
            className="nav-join-btn"
            onClick={closeMenu}
          >
            Join the club <ArrowUpRight size={16} />
          </Link>

          {/* Guest login button */}
          {!loading && !isAuthenticated && (
            <Link
              to="/login"
              className="nav-login-btn"
              onClick={closeMenu}
            >
              Login
            </Link>
          )}

          {/* Authenticated user's profile */}
          {!loading && isAuthenticated && (
            <div className="nav-profile" ref={profileRef}>

              <button
                type="button"
                className="nav-profile-trigger"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
              >
                <span className="nav-profile-avatar">
                  {user?.profile_image ? (
                    <img
                      src={user.profile_image}
                      alt=""
                    />
                  ) : (
                    userInitial
                  )}
                </span>

                <span className="nav-profile-name">
                  {user?.full_name?.split(" ")[0] || "Account"}
                </span>

                <ChevronDown
                  size={16}
                  className={profileOpen ? "profile-chevron-open" : ""}
                />
              </button>

              {profileOpen && (
                <div className="nav-profile-dropdown">

                  <div className="profile-dropdown-header">
                    <span className="nav-profile-avatar profile-avatar-large">
                      {user?.profile_image ? (
                        <img
                          src={user.profile_image}
                          alt=""
                        />
                      ) : (
                        userInitial
                      )}
                    </span>

                    <div className="profile-user-info">
                      <strong>{user?.full_name}</strong>
                      <span>{user?.email}</span>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider" />

                  <Link
                    to="/dashboard"
                    onClick={() => {
                      setProfileOpen(false);
                      closeMenu();
                    }}
                  >
                    <LayoutDashboard size={17} />
                    My Dashboard
                  </Link>

                  <Link
  to="/profile"
  onClick={() => {
    setProfileOpen(false);
    closeMenu();
  }}
>
  <UserRound size={17} />
  My Profile
</Link>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    Logout
                  </button>

                </div>
              )}
            </div>
          )}

        </div>
      </nav>
    </header>
  );
}


function HeroArtwork() {
  return (
    <div className="hero-artwork hero-logo-scene" aria-label="Global Minds Club logo animation">
      <div className="hero-logo-stage">
        <div className="hero-logo-shadow" />
        <div className="hero-logo-tile">
          <div className="hero-logo-face">
            <img src="/images/club-logo.png" alt="Global Minds Club — four people around a table" />
          </div>
        </div>
      </div>
      <div className="hero-logo-caption">
        <span className="caption-dot" />
        CONNECT · SHARE · CREATE
      </div>
      <span className="hero-logo-accent accent-orange" />
      <span className="hero-logo-accent accent-green" />
      <span className="hero-logo-accent accent-cyan" />
    </div>
  );
}

function Home() {
  return (
    <>
      <Navbar />

      <main className="home-main">
        <section className="hero-section" id="home">
          <div className="hero-background-circle circle-one" />
          <div className="hero-background-circle circle-two" />

          <div className="container hero-container">
            <motion.div
              className="hero-content"
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="eyebrow">
                <span className="eyebrow-line" />
                A COMMUNITY OF CURIOUS MINDS
              </div>

              <h1>
                Think beyond.
                <br />
                <span className="gradient-text">Build together.</span>
              </h1>

              <p className="hero-description">
                A space where technology meets creativity, ideas become
                possibilities and curious minds come together to learn,
                connect and innovate.
              </p>

              <div className="hero-actions">
                <a href="#membership" className="primary-button">
                  Explore the club <ArrowUpRight size={18} />
                </a>
                <a href="#about" className="secondary-button">
                  Discover who we are <ArrowRight size={17} />
                </a>
              </div>

              <div className="hero-note">
                <div className="note-avatars">
                  <span className="avatar avatar-orange">G</span>
                  <span className="avatar avatar-green">M</span>
                  <span className="avatar avatar-cyan">C</span>
                </div>
                <p>Learn. Share. Collaborate. Grow.</p>
              </div>
            </motion.div>

            <motion.div
              className="hero-visual"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
            >
              <HeroArtwork />
            </motion.div>
          </div>

          <div className="hero-bottom-line">
            <span>SCROLL TO EXPLORE</span>
            <div />
            <span>01 / 05</span>
          </div>
        </section>

        <section className="intro-strip" id="about">
          <div className="container intro-inner">
            <span className="section-kicker">WHO WE ARE</span>
            <h2>
              Great things happen when
              <span> minds connect.</span>
            </h2>
            <p>
              Global Minds Club brings together technology enthusiasts,
              learners and innovators to exchange ideas, explore new
              technologies and create meaningful experiences.
            </p>
          </div>
        </section>

        <section className="activities-section" id="activities">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-kicker">WHAT WE DO</span>
                <h2>
                  More than a club.
                  <br />
                  <span>A place to grow.</span>
                </h2>
              </div>
              <p>
                Discover opportunities to learn, contribute and make
                technology more meaningful through shared experiences.
              </p>
            </div>

            <div className="activity-grid">
              {activities.map((activity, index) => {
                const Icon = activity.icon

                return (
                  <motion.article
                    className={`activity-card ${activity.color}`}
                    key={activity.number}
                    initial={{ opacity: 0, y: 35 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, delay: index * 0.1 }}
                  >
                    <div className="activity-top">
                      <div className="activity-icon">
                        <Icon size={24} />
                      </div>
                      <span>{activity.number}</span>
                    </div>

                    <h3>{activity.title}</h3>
                    <p>{activity.description}</p>

                    {activity.number === "01" ? (
  <Link to="/forum" className="activity-link">
    {activity.link} <ArrowUpRight size={17} />
  </Link>
) : activity.number === "02" ? (
  <Link to="/workshops" className="activity-link">
    {activity.link} <ArrowUpRight size={17} />
  </Link>
) : activity.number === "04" ? (
  <Link to="/membership" className="activity-link">
    {activity.link} <ArrowUpRight size={17} />
  </Link>
) : (
  <Link to="/membership" className="activity-link">
    {activity.link} <ArrowUpRight size={17} />
  </Link>
)}
                  </motion.article>
                )
              })}
            </div>
          </div>
        </section>

        <section className="workshop-section" id="workshops">
          <div className="container workshop-container">
            <div className="workshop-copy">
              <span className="section-kicker">LEARN BY DOING</span>
              <h2>
                Turn curiosity
                <br />
                into <span>capability.</span>
              </h2>
              <p>
                Explore practical workshops, interactive sessions and
                learning experiences designed to help you understand
                technology beyond the classroom.
              </p>

              <Link to="/workshops" className="primary-button">
  Explore workshops <ArrowUpRight size={18} />
</Link>
            </div>

            <div className="workshop-visual">
              <div className="workshop-card-back" />
              <div className="workshop-card">
                <div className="workshop-card-top">
                  <span>GLOBAL MINDS / LEARNING</span>
                  <MoveUpRight size={20} />
                </div>
                <div className="workshop-symbol">
                  <Code2 size={48} />
                </div>
                <h3>Learn something new. Build something real.</h3>
                <div className="workshop-card-bottom">
                  <span>WORKSHOPS & EVENTS</span>
                  <span className="workshop-card-dot" />
                </div>
              </div>
              <div className="workshop-floating-tag">
                <Sparkles size={16} />
                HANDS-ON LEARNING
              </div>
            </div>
          </div>
        </section>

        <section className="community-section" id="community">
          <div className="container community-container">
            <div className="community-visual">
              <div className="community-circle circle-a" />
              <div className="community-circle circle-b" />
              <div className="community-center">
                <MessageCircle size={42} />
                <span>SHARE IDEAS</span>
              </div>
              <span className="community-tag tag-a">ASK</span>
              <span className="community-tag tag-b">LEARN</span>
              <span className="community-tag tag-c">ANSWER</span>
            </div>

            <div className="community-copy">
              <span className="section-kicker">THE COMMUNITY</span>
              <h2>
                Your questions
                <br />
                can start <span>something big.</span>
              </h2>
              <p>
                Join conversations, ask technical questions, share
                solutions and learn from the collective knowledge of
                the community.
              </p>

              <Link to="/forum" className="primary-button">
                Explore the forum <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section className="membership-section" id="membership">
          <div className="container">
            <div className="membership-card">
              <div className="membership-decoration decoration-one" />
              <div className="membership-decoration decoration-two" />

              <div className="membership-content">
                <span className="membership-kicker">
                  YOUR NEXT CHAPTER STARTS HERE
                </span>
                <h2>
                  Have an idea?
                  <br />
                  <span>Find your people.</span>
                </h2>
                <p>
                  Become part of a community that believes in curiosity,
                  collaboration and continuous learning.
                </p>
                <Link to="/membership" className="membership-button">
  Become a member <ArrowUpRight size={18} />
</Link>
              </div>

              <div className="membership-mark">
                <img src="/images/club-logo.png" alt="" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-main">
          <a href="#home" className="brand footer-brand">
            <img src="/images/club-logo.png" alt="Global Minds Club logo" />
            <span>
              GLOBAL MINDS
              <small>CLUB</small>
            </span>
          </a>

          <p>
            Connecting minds. Sharing knowledge.
            <br />
            Creating possibilities.
          </p>

          <a href="#home" className="back-to-top">
            Back to top <ArrowUpRight size={17} />
          </a>
        </div>

        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Global Minds Club.</span>
          <span>Built for curious minds.</span>
        </div>
      </footer>
    </>
  )
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="route-loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="route-loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function DashboardRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="route-loading">Loading...</div>;
  }

  return (
    <Navigate
      to={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"}
      replace
    />
  );
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="route-loading">Loading...</div>;
  }

  if (user) {
    return <DashboardRedirect />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>

<Routes>
  {/* Public home page */}
  <Route path="/" element={<Home />} />

  {/* Shared layout for community pages */}
  <Route element={<UserDashboardLayout />}>
    {/* Public community pages */}
    <Route path="/forum" element={<Forum />} />

    <Route
      path="/forum/:questionId"
      element={<QuestionDetails />}
    />

    <Route path="/workshops" element={<Workshops />} />

    <Route
      path="/workshops/:id"
      element={<WorkshopDetails />}
    />

    {/* Protected member pages */}
    <Route
      path="/membership"
      element={
        <ProtectedRoute>
          <Membership />
        </ProtectedRoute>
      }
    />

    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <DashboardRedirect />
        </ProtectedRoute>
      }
    />
  </Route>

  {/* Separate admin panel */}
  <Route
    path="/admin"
    element={
      <AdminRoute>
        <AdminDashboardLayout />
      </AdminRoute>
    }
  >
    <Route
  path="registrations"
  element={<AdminWorkshopRegistrations />}
/>
    <Route
      index
      element={<Navigate to="/admin/dashboard" replace />}
    />

    <Route
  path="dashboard"
  element={<AdminDashboard />}
/>
<Route
  path="workshops"
  element={<AdminWorkshops />}
/>
    <Route path="memberships" element={<AdminMemberships />} />
  </Route>

  {/* Protected user profile */}
  <Route
    path="/profile"
    element={
      <ProtectedRoute>
        <Profile />
      </ProtectedRoute>
    }
  />

  {/* Guest-only pages */}
  <Route
    path="/register"
    element={
      <GuestRoute>
        <Register />
      </GuestRoute>
    }
  />

  <Route
    path="/login"
    element={
      <GuestRoute>
        <Login />
      </GuestRoute>
    }
  />

  {/* Unknown routes */}
  <Route
    path="*"
    element={<Navigate to="/" replace />}
  />
</Routes>

    </BrowserRouter>
  );
}

export default App;