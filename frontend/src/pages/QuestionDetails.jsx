
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  MessageCircle,
  Eye,
  Clock3,
  Send,
  RefreshCw,
  BookOpen,
  Flame,
  CalendarDays,
  CircleHelp,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/useAuth";
import "./QuestionDetails.css";

export default function QuestionDetails() {
  const { questionId } = useParams();
  const viewedQuestionIdRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answerContent, setAnswerContent] = useState("");
  const [creditBalance, setCreditBalance] = useState(
    user?.wallet_balance ?? 0
  );

  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [answerSort, setAnswerSort] = useState("oldest");

  useEffect(() => {
    setCreditBalance(user?.wallet_balance ?? 0);
  }, [user?.wallet_balance]);

  const loadQuestion = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/questions/${questionId}`);

      setQuestion(response.data.question);
      setAnswers(response.data.answers || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load this question."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewedQuestionIdRef.current === questionId) return;

    viewedQuestionIdRef.current = questionId;
    loadQuestion();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId]);

  const sortedAnswers = useMemo(() => {
    return [...answers].sort((a, b) => {
      const first = new Date(a.created_at).getTime();
      const second = new Date(b.created_at).getTime();

      return answerSort === "newest"
        ? second - first
        : first - second;
    });
  }, [answers, answerSort]);

  const handleAnswerSubmit = async (event) => {
    event.preventDefault();

    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: `/forum/${questionId}` },
      });
      return;
    }

    if (!answerContent.trim()) {
      setNotice("Please enter your answer.");
      return;
    }

    if (creditBalance < 1) {
      setNotice("You need at least 1 credit to post an answer.");
      return;
    }

    try {
      setPosting(true);
      setNotice("");

      const response = await api.post(
        `/questions/${questionId}/answers`,
        { content: answerContent.trim() }
      );

      setAnswers((previous) => [
        ...previous,
        {
          ...response.data.answer,
          author_name: user?.full_name || "You",
        },
      ]);

      if (typeof response.data.wallet_balance === "number") {
        setCreditBalance(response.data.wallet_balance);
      }

      setAnswerContent("");
      setNotice("Your answer was posted successfully.");

      window.dispatchEvent(new Event("auth:refresh-user"));
    } catch (err) {
      setNotice(
        err.response?.data?.message ||
          "Unable to post your answer. Please try again."
      );
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="qd-state">
        <RefreshCw className="qd-spinner" size={23} />
        <span>Loading question...</span>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="qd-state qd-state-error">
        <CircleHelp size={28} />
        <strong>{error || "Question not found."}</strong>
        <Link to="/forum" className="qd-back-button">
          <ArrowLeft size={16} /> Back to Forum
        </Link>
      </div>
    );
  }

  const postedDate = question.created_at
    ? new Date(question.created_at).toLocaleDateString()
    : "Date unavailable";

  return (
    <div className="question-detail-page">
      <div className="qd-breadcrumb">
        <Link to="/forum">
          <ArrowLeft size={16} />
          Back to discussions
        </Link>
        <span>/</span>
        <span>Question</span>
      </div>

      <div className="qd-layout">
        <main className="qd-main-column">
          {/* QUESTION */}
          <article className="qd-question-card">
            <div className="qd-card-kicker">
              COMMUNITY QUESTION
            </div>

            <h1>{question.title}</h1>

            <div className="qd-question-meta">
              <span>
                Asked by <strong>{question.author_name || "Community member"}</strong>
              </span>
              <span>
                <Clock3 size={14} />
                {postedDate}
              </span>
              <span>
                <Eye size={15} />
                {question.views || 0} views
              </span>
            </div>

            <div className="qd-question-content">
              {question.content}
            </div>

            <div className="qd-question-footer">
              <span>
                <MessageCircle size={15} />
                {answers.length} {answers.length === 1 ? "answer" : "answers"}
              </span>
              <Link to="/forum">Explore more discussions</Link>
            </div>
          </article>

          {/* ANSWERS */}
          <section className="qd-answers-section">
            <div className="qd-section-heading">
              <div>
                <span className="qd-card-kicker">COMMUNITY RESPONSES</span>
                <h2>
                  {answers.length} {answers.length === 1 ? "Answer" : "Answers"}
                </h2>
              </div>

              {answers.length > 1 && (
                <div className="qd-sort-control">
                  <label htmlFor="answer-sort">Sort:</label>
                  <select
                    id="answer-sort"
                    value={answerSort}
                    onChange={(event) => setAnswerSort(event.target.value)}
                  >
                    <option value="oldest">Oldest first</option>
                    <option value="newest">Newest first</option>
                  </select>
                </div>
              )}
            </div>

            {answers.length === 0 ? (
              <div className="qd-empty-answers">
                <MessageCircle size={24} />
                <div>
                  <strong>No answers yet</strong>
                  <p>Be the first to share a helpful response.</p>
                </div>
              </div>
            ) : (
              <div className="qd-answer-list">
                {sortedAnswers.map((answer) => {
                  const authorName = answer.author_name || "Member";
                  const answerDate = answer.created_at
                    ? new Date(answer.created_at).toLocaleDateString()
                    : "";

                  return (
                    <article className="qd-answer-card" key={answer.id}>
                      <div className="qd-answer-author">
                        <div className="qd-answer-avatar">
                          {authorName.charAt(0).toUpperCase()}
                        </div>

                        <div className="qd-answer-author-info">
                          <strong>{authorName}</strong>
                          <small>{answerDate}</small>
                        </div>
                      </div>

                      <p>{answer.content}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* ANSWER FORM */}
          <section className="qd-answer-editor">
            <div className="qd-editor-heading">
              <div>
                <span className="qd-card-kicker">SHARE YOUR KNOWLEDGE</span>
                <h2>Your answer</h2>
                <p>
                  Explain your solution clearly and help the community learn.
                </p>
              </div>
              <BookOpen size={23} />
            </div>

            <form onSubmit={handleAnswerSubmit}>
              <textarea
                value={answerContent}
                onChange={(event) => setAnswerContent(event.target.value)}
                placeholder="Write a clear and helpful answer..."
                rows={5}
                required
              />

              {notice && (
                <div className="qd-notice" role="status">
                  {notice}
                </div>
              )}

              <div className="qd-editor-footer">
                <span>
                  {isAuthenticated
                    ? `Available credits: ${creditBalance} · 1 credit per answer`
                    : "Log in to post an answer"}
                </span>

                <button
                  type="submit"
                  disabled={posting || (isAuthenticated && creditBalance < 1)}
                >
                  {posting ? "Posting..." : "Post answer"}
                  <Send size={15} />
                </button>
              </div>
            </form>
          </section>
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="qd-right-sidebar">
          <section className="qd-side-card">
            <div className="qd-side-card-heading">
              <Flame size={18} />
              <h3>Question activity</h3>
            </div>

            <div className="qd-stat-row">
              <span>Views</span>
              <strong>{question.views || 0}</strong>
            </div>
            <div className="qd-stat-row">
              <span>Answers</span>
              <strong>{answers.length}</strong>
            </div>
            <div className="qd-stat-row">
              <span>Posted</span>
              <strong>{postedDate}</strong>
            </div>
          </section>

          <section className="qd-side-card">
            <div className="qd-side-card-heading">
              <CircleHelp size={18} />
              <h3>Answering guidelines</h3>
            </div>

            <ul className="qd-guidelines">
              <li>Address the question directly.</li>
              <li>Explain your reasoning and include examples where useful.</li>
              <li>Keep your response respectful and constructive.</li>
              <li>Avoid duplicate or unrelated answers.</li>
            </ul>
          </section>

          <section className="qd-side-card qd-learning-card">
            <div className="qd-side-card-heading">
              <CalendarDays size={18} />
              <h3>Keep learning</h3>
            </div>

            <p>
              Continue learning and connect with the Global Minds Club
              community through upcoming workshops.
            </p>

            <Link to="/workshops">
              Explore workshops <ArrowLeft size={14} />
            </Link>
          </section>

          <section className="qd-side-card qd-community-card">
            <div className="qd-side-card-heading">
              <MessageCircle size={18} />
              <h3>Community discussions</h3>
            </div>
            <p>
              Have another question? Explore other discussions or start
              a new conversation with the community.
            </p>
            <Link to="/forum">Browse the forum</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}