import { useEffect, useRef, useState } from "react";

const TEST_TIME = 10 * 60;

async function api(path, token, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function Login({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const path = signup ? "/auth/signup" : "/auth/login";
      const data = await api(path, null, {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      onLogin(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="container min-vh-100 d-flex align-items-center py-4">
      <div className="row justify-content-center w-100">
        <div className="col-12 col-md-7 col-lg-5">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h1 className="h3 mb-4">Online Test App</h1>
              <h2 className="h5">{signup ? "Create an account" : "Student login"}</h2>
              <form onSubmit={handleSubmit}>
                {signup && (
                  <div className="mb-3">
                    <label className="form-label">Name</label>
                    <input className="form-control" value={name} onChange={(event) => setName(event.target.value)} required />
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input className="form-control" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <input
                    className="form-control"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={signup ? 8 : undefined}
                    required
                  />
                </div>
                {error && <div className="alert alert-danger py-2">{error}</div>}
                <button className="btn btn-primary w-100" type="submit">
                  {signup ? "Sign up" : "Log in"}
                </button>
              </form>
              <p className="mt-3 mb-0">
                {signup ? "Already registered?" : "New student?"}{" "}
                <button className="btn btn-link p-0 align-baseline" type="button" onClick={() => { setError(""); setSignup(!signup); }}>
                  {signup ? "Log in" : "Create an account"}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Attempts({ attempts, onSelect }) {
  if (!attempts.length) return <p className="text-secondary">No test attempts yet.</p>;

  return (
    <ul className="list-group">
      {attempts.map((attempt) => (
        <li className="list-group-item" key={attempt.id}>
          <button className="btn btn-link p-0 text-start" onClick={() => onSelect(attempt.id)}>
            {new Date(attempt.submittedAt).toLocaleString()} — Score: {attempt.score}/{attempt.total}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Home({ user, attempts, onStart, onHistory, onSelectAttempt }) {
  return (
    <main className="container py-4">
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h3">Welcome, {user.name}</h1>
          <p>Take a 10-question test. You have 10 minutes to complete it.</p>
          <button className="btn btn-primary me-2 mb-3" onClick={onStart}>Start test</button>
          <button className="btn btn-outline-secondary mb-3" onClick={onHistory}>View test history</button>
          <h2 className="h5 mt-3">Recent attempts</h2>
          <Attempts attempts={attempts.slice(0, 3)} onSelect={onSelectAttempt} />
        </div>
      </div>
    </main>
  );
}

function Test({ token, onSubmit, onExit }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(TEST_TIME);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);
  const submitRef = useRef(null);

  useEffect(() => {
    api("/test/questions", token)
      .then((data) => setQuestions(data.questions))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function submitTest(timedOut = false) {
    if (submitted.current || questions.length !== 10) return;
    submitted.current = true;
    setSubmitting(true);
    setError("");

    try {
      const data = await api("/test/submit", token, {
        method: "POST",
        body: JSON.stringify({
          answers: questions.map((question) => ({
            questionId: question.id,
            selectedAnswer: answers[question.id] ?? null,
          })),
        }),
      });
      onSubmit(data.attempt, timedOut);
    } catch (requestError) {
      submitted.current = false;
      setSubmitting(false);
      setError(requestError.message);
    }
  }

  submitRef.current = submitTest;

  useEffect(() => {
    if (questions.length !== 10) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          clearInterval(timer);
          submitRef.current(true);
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [questions.length]);

  if (loading) return <main className="container py-4"><p>Loading questions...</p></main>;
  if (error && !questions.length) {
    return (
      <main className="container py-4">
        <div className="alert alert-danger">{error}</div>
        <button className="btn btn-secondary" onClick={onExit}>Back</button>
      </main>
    );
  }
  if (!questions.length) return null;

  const question = questions[current];
  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const seconds = (secondsLeft % 60).toString().padStart(2, "0");

  return (
    <main className="container py-4">
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <button className="btn btn-link p-0" onClick={onExit}>Exit test</button>
            <span className="badge text-bg-secondary fs-6">Time left: {minutes}:{seconds}</span>
          </div>
          <p className="text-secondary">Question {current + 1} of {questions.length} — {question.subject}</p>
          <h2 className="h4">{question.prompt}</h2>
          <div className="d-grid gap-2 my-4">
            {question.options.map((option, index) => (
              <button
                className={`btn ${answers[question.id] === index ? "btn-primary" : "btn-outline-secondary"} text-start`}
                key={option}
                onClick={() => setAnswers({ ...answers, [question.id]: index })}
              >
                {String.fromCharCode(65 + index)}. {option}
              </button>
            ))}
          </div>
          {error && <div className="alert alert-danger py-2">{error}</div>}
          <div className="d-flex justify-content-between">
            <button className="btn btn-secondary" disabled={current === 0} onClick={() => setCurrent(current - 1)}>Previous</button>
            {current < questions.length - 1 ? (
              <button className="btn btn-primary" onClick={() => setCurrent(current + 1)}>Next</button>
            ) : (
              <button className="btn btn-success" disabled={submitting} onClick={() => submitTest(false)}>
                {submitting ? "Submitting..." : "Submit test"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Results({ attempt, timedOut, onHome, onHistory }) {
  return (
    <main className="container py-4">
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h3">Test result</h1>
          {timedOut && <div className="alert alert-warning">Time ran out. Your test was submitted automatically.</div>}
          <h2 className="h5">Your score: {attempt.score}/{attempt.total}</h2>
          <h3 className="h5 mt-4">Answer review</h3>
          {attempt.questions.map((question, index) => (
            <div className="card mb-3" key={`${question.questionId}-${index}`}>
              <div className="card-body">
                <p><strong>{index + 1}. {question.prompt}</strong></p>
                <p>Your answer: {question.selectedAnswer === null ? "Not answered" : question.options[question.selectedAnswer]}</p>
                <p>Correct answer: {question.options[question.correctAnswer]}</p>
                <span className={`badge ${question.isCorrect ? "text-bg-success" : "text-bg-danger"}`}>
                  {question.isCorrect ? "Correct" : "Incorrect"}
                </span>
              </div>
            </div>
          ))}
          <button className="btn btn-primary me-2" onClick={onHome}>Back to home</button>
          <button className="btn btn-outline-secondary" onClick={onHistory}>View history</button>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("quizly-token") || "");
  const [user, setUser] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [page, setPage] = useState("home");
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [timedOut, setTimedOut] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    async function loadUserAndAttempts() {
      try {
        const profile = await api("/auth/me", token);
        const history = await api("/test/history", token);
        setUser(profile.user);
        setAttempts(history.attempts);
      } catch {
        localStorage.removeItem("quizly-token");
        setToken("");
      } finally {
        setLoading(false);
      }
    }

    loadUserAndAttempts();
  }, [token]);

  function login(data) {
    localStorage.setItem("quizly-token", data.token);
    setToken(data.token);
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("quizly-token");
    setToken("");
    setUser(null);
    setAttempts([]);
    setPage("home");
  }

  async function openAttempt(id) {
    try {
      const data = await api(`/test/history/${id}`, token);
      setSelectedAttempt(data.attempt);
      setTimedOut(false);
      setPage("result");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function finishTest(attempt, wasTimedOut) {
    setSelectedAttempt(attempt);
    setTimedOut(wasTimedOut);
    setAttempts([attempt, ...attempts]);
    setPage("result");
  }

  if (!token) return <Login onLogin={login} />;
  if (loading || !user) return <main className="container py-4">Loading...</main>;

  return (
    <>
      <header className="navbar bg-white border-bottom">
        <div className="container">
          <span className="navbar-brand mb-0">Online Test App</span>
          <div className="d-flex gap-2">
            <button className="btn btn-outline-primary btn-sm" onClick={() => setPage("home")}>Home</button>
            <button className="btn btn-outline-primary btn-sm" onClick={() => setPage("history")}>History</button>
            <button className="btn btn-outline-secondary btn-sm" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      {error && <div className="container mt-3"><div className="alert alert-danger">{error}</div></div>}
      {page === "home" && (
        <Home
          user={user}
          attempts={attempts}
          onStart={() => { setError(""); setPage("test"); }}
          onHistory={() => setPage("history")}
          onSelectAttempt={openAttempt}
        />
      )}
      {page === "history" && (
        <main className="container py-4">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h1 className="h3">Test history</h1>
              <Attempts attempts={attempts} onSelect={openAttempt} />
            </div>
          </div>
        </main>
      )}
      {page === "test" && (
        <Test key={page} token={token} onSubmit={finishTest} onExit={() => setPage("home")} />
      )}
      {page === "result" && selectedAttempt && (
        <Results
          attempt={selectedAttempt}
          timedOut={timedOut}
          onHome={() => setPage("home")}
          onHistory={() => setPage("history")}
        />
      )}
    </>
  );
}
