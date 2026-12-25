
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MessageCircle,
  Search,
  Plus,
  MessagesSquare,
  CircleHelp,
  Clock3,
  RefreshCw,
  X,
  CalendarDays,
  UserRound,
  ArrowUpRight,
  TrendingUp,
  Flame,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";
import "./Forum.css";

const filters = [
  { id: "newest", label: "Newest" },
  { id: "active", label: "Active" },
  { id: "unanswered", label: "Unanswered" },
  { id: "views", label: "Most viewed" },
];

export default function Forum() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeFilter, setActiveFilter] = useState("newest");

  const walletBalance = Number(user?.wallet_balance ?? 0);

  const loadQuestions = async (searchTerm = search) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/questions", {
        params: {
          search: searchTerm.trim(),
          page: 1,
          limit: 20,
        },
      });

      setQuestions(response.data.questions || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We couldn't load discussions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions("");
    // Initial load only. Search is submitted explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    loadQuestions(search);
  };

  const openComposer = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/forum" } });
      return;
    }

    setNotice("");
    setShowComposer(true);
  };

  const submitQuestion = async (event) => {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      setNotice("Please enter both a title and a description.");
      return;
    }

    if (walletBalance < 1) {
      setNotice("You need at least 1 credit to post a question.");
      return;
    }

    try {
      setPosting(true);
      setNotice("");

      const response = await api.post("/questions", {
        title: title.trim(),
        content: content.trim(),
      });

      setTitle("");
      setContent("");
      setShowComposer(false);

      setNotice("Your question has been published. 1 credit was used.");

      await loadQuestions(search);

      if (typeof response.data.wallet_balance === "number") {
        window.dispatchEvent(new Event("auth:refresh-user"));
      } else {
        window.dispatchEvent(new Event("auth:refresh-user"));
      }
    } catch (err) {
      setNotice(
        err.response?.data?.message ||
          "Your question could not be posted. Please try again."
      );
    } finally {
      setPosting(false);
    }
  };

  const visibleQuestions = useMemo(() => {
    const items = [...questions];

    switch (activeFilter) {
      case "active":
        return items.sort((a, b) => {
          const activityA =
            Number(a.answer_count || 0) * 10 + Number(a.views || 0);
          const activityB =
            Number(b.answer_count || 0) * 10 + Number(b.views || 0);
          return activityB - activityA;
        });

      case "unanswered":
        return items.filter((question) => Number(question.answer_count || 0) === 0);

      case "views":
        return items.sort(
          (a, b) => Number(b.views || 0) - Number(a.views || 0)
        );

      case "newest":
      default:
        return items.sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );
    }
  }, [questions, activeFilter]);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Date unavailable";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const firstName = user?.full_name?.split(" ")[0] || "there";

  return (
    <div className="forum-page">

      {/* WORKSPACE */}
      <main className="forum-workspace">

        {/* MAIN COLUMN */}
        <section className="forum-center">
          <div className="forum-page-heading">
            <div>
              {/* <div className="forum-breadcrumb">
                GLOBAL MINDS <span>/</span> WORKSPACE
              </div>
              <h1>Technical Forum</h1> */}
              <h1>
                Welcome, {firstName}. Explore and learn with the community.
              </h1>
            </div>

            <button
              className="forum-ask-button"
              onClick={openComposer}
            >
              <Plus size={17} />
              Ask a question
            </button>
          </div>

          {/* COMPACT HERO */}
          <section className="forum-hero">
            <div className="forum-hero-copy">
              <span className="forum-eyebrow">
                <MessagesSquare size={15} />
                THE KNOWLEDGE COMMUNITY
              </span>
              <h2>
                Ideas grow when <span>shared.</span>
              </h2>
              <p>
                Ask thoughtful questions, share what you know and solve
                problems together.
              </p>
            </div>

            <div className="forum-hero-mark">
              <MessageCircle size={29} />
            </div>
          </section>

          {/* SEARCH */}
          <form className="forum-search" onSubmit={handleSearch}>
            <Search size={19} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions, topics or keywords..."
              aria-label="Search questions"
            />
            {search && (
              <button
                type="button"
                className="forum-clear-search"
                onClick={() => {
                  setSearch("");
                  loadQuestions("");
                }}
                aria-label="Clear search"
              >
                <X size={17} />
              </button>
            )}
            <button type="submit">Search</button>
          </form>

          {/* COMPOSER */}
          {showComposer && (
            <form className="forum-composer" onSubmit={submitQuestion}>
              <div className="forum-composer-heading">
                <div>
                  <span className="forum-section-kicker">
                    START A DISCUSSION
                  </span>
                  <h3>Ask the community</h3>
                  <p>
                    Posting a question uses 1 credit. Your current balance:{" "}
                    {walletBalance}.
                  </p>
                </div>

                <button
                  type="button"
                  className="forum-close-button"
                  onClick={() => setShowComposer(false)}
                  aria-label="Close form"
                >
                  <X size={19} />
                </button>
              </div>

              <label htmlFor="question-title">Question title</label>
              <input
                id="question-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={180}
                placeholder="Be clear and specific"
                required
              />

              <label htmlFor="question-content">Details</label>
              <textarea
                id="question-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={5}
                placeholder="Include the context and what you have tried..."
                required
              />

              {notice && <div className="forum-notice">{notice}</div>}

              <div className="forum-composer-footer">
                <span>
                  <CircleHelp size={15} />
                  Be respectful and share useful context.
                </span>

                <button type="submit" disabled={posting || walletBalance < 1}>
                  {posting ? "Publishing..." : "Publish question"}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </form>
          )}

          {!showComposer && notice && (
            <div className="forum-success-notice">{notice}</div>
          )}

          {/* DISCUSSION LIST */}
          <section className="forum-discussions">
            <div className="forum-discussions-heading">
              <div>
                <span className="forum-section-kicker">
                  COMMUNITY DISCUSSIONS
                </span>
                <h2>Explore questions</h2>
                <p>
                  {visibleQuestions.length}{" "}
                  {visibleQuestions.length === 1 ? "discussion" : "discussions"}
                  {search.trim() ? " matching your search" : " in this list"}
                </p>
              </div>
            </div>

            <div className="forum-filter-bar">
              <div className="forum-filter-tabs">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    className={
                      activeFilter === filter.id ? "active" : ""
                    }
                    onClick={() => setActiveFilter(filter.id)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <span className="forum-result-count">
                {questions.length} loaded
              </span>
            </div>

            {loading ? (
              <div className="forum-state">
                <RefreshCw className="forum-spinner" size={22} />
                Loading discussions...
              </div>
            ) : error ? (
              <div className="forum-state forum-state-error">
                {error}
                <button onClick={() => loadQuestions(search)}>
                  Try again
                </button>
              </div>
            ) : visibleQuestions.length === 0 ? (
              <div className="forum-empty">
                <div>
                  <MessageCircle size={25} />
                </div>
                <h3>No discussions found</h3>
                <p>
                  {activeFilter === "unanswered"
                    ? "There are no unanswered questions in the currently loaded discussions."
                    : search
                    ? "Try another search term, or start a new discussion."
                    : "Be the first to ask a question and start the conversation."}
                </p>
                <button className="forum-ask-button" onClick={openComposer}>
                  <Plus size={16} />
                  Ask a question
                </button>
              </div>
            ) : (
              <div className="forum-question-list">
                {visibleQuestions.map((question) => (
                  <article className="forum-question-card" key={question.id}>
                    <div className="forum-question-metrics">
                      <strong>{Number(question.answer_count || 0)}</strong>
                      <span>answers</span>
                      <strong>{Number(question.views || 0)}</strong>
                      <span>views</span>
                    </div>

                    <div className="forum-question-body">
                      <Link
                        to={`/forum/${question.id}`}
                        className="forum-question-title"
                      >
                        {question.title}
                      </Link>

                      <p>{question.content}</p>

                      <div className="forum-question-meta">
                        <span className="forum-author">
                          <UserRound size={13} />
                          {question.author_name || "Community member"}
                        </span>

                        <span>
                          <Clock3 size={13} />
                          {formatDate(question.created_at)}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/forum/${question.id}`}
                      className="forum-question-open"
                      aria-label={`Open ${question.title}`}
                    >
                      <ArrowUpRight size={18} />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="forum-right-sidebar">
          <section className="forum-right-card">
            <div className="forum-right-card-heading">
              <TrendingUp size={17} />
              <h3>Forum activity</h3>
            </div>

            <div className="forum-activity-row">
              <span>Discussions loaded</span>
              <strong>{questions.length}</strong>
            </div>
            <div className="forum-activity-row">
              <span>Answers in this list</span>
              <strong>
                {questions.reduce(
                  (total, question) =>
                    total + Number(question.answer_count || 0),
                  0
                )}
              </strong>
            </div>
            <div className="forum-activity-row">
              <span>Views in this list</span>
              <strong>
                {questions.reduce(
                  (total, question) => total + Number(question.views || 0),
                  0
                )}
              </strong>
            </div>
            <p className="forum-widget-note">
              Counts reflect the discussions currently loaded.
            </p>
          </section>

          <section className="forum-right-card">
            <div className="forum-right-card-heading">
              <Flame size={17} />
              <h3>Make the most of the forum</h3>
            </div>

            <ul className="forum-guidelines">
              <li>Use a clear, specific question title.</li>
              <li>Explain what you have already tried.</li>
              <li>Keep discussions respectful and constructive.</li>
              <li>Share useful answers with the community.</li>
            </ul>
          </section>

          <section className="forum-right-card forum-workshop-card">
            <div className="forum-right-card-heading">
              <CalendarDays size={17} />
              <h3>Keep learning</h3>
            </div>
            <p>
              Explore upcoming workshops and learning opportunities from
              Global Minds Club.
            </p>
            <Link to="/workshops">
              Explore workshops <ArrowUpRight size={15} />
            </Link>
          </section>

          <section className="forum-right-card forum-join-card">
            <div className="forum-right-card-heading">
              <MessagesSquare size={17} />
              <h3>Have something to ask?</h3>
            </div>
            <p>
              Start a conversation and invite the community to share their
              knowledge.
            </p>
            <button onClick={openComposer}>
              <Plus size={15} />
              Ask a question
            </button>
          </section>
        </aside>
      </main>

      <footer className="forum-footer">
        <span>© {new Date().getFullYear()} Global Minds Club</span>
        <span>Learn. Share. Collaborate. Grow.</span>
      </footer>
    </div>
  );
}
