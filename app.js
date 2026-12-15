// ============================================
// app.js - QuizVerse Frontend Logic
// Handles: auth, quiz flow, timer, results
// ============================================

// ---- CONFIG ----
// The base URL for all API calls. Change this if your server runs on a different port.
const API_URL = "http://localhost:5000/api";

// ---- APP STATE ----
// These variables track the current state of the quiz
let questions = [];         // Array of question objects from the server
let currentIndex = 0;       // Which question we're on (0-based)
let userAnswers = [];        // Stores the user's selected answer for each question
let score = 0;               // Running score during the quiz
let timerInterval = null;    // Holds the setInterval reference for the countdown
let timeLeft = 30;           // Seconds left for current question
let answerSelected = false;  // Prevents selecting multiple answers

// ============================================
// HELPER: Get stored JWT token
// ============================================
const getToken = () => localStorage.getItem("quizToken");

// ============================================
// HELPER: Show a specific view (page)
// Hides all views, then shows the target one
// ============================================
function showView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

// ============================================
// HELPER: Show a message (error or success)
// in the auth form
// ============================================
function showMessage(text, type = "error") {
  const box = document.getElementById("auth-message");
  box.textContent = text;
  box.className = `message ${type}`;
  box.classList.remove("hidden");
  // Auto-hide after 4 seconds
  setTimeout(() => box.classList.add("hidden"), 4000);
}

// ============================================
// AUTH: Switch between Login and Register tabs
// ============================================
function switchTab(tab) {
  document.getElementById("login-form").classList.toggle("active", tab === "login");
  document.getElementById("register-form").classList.toggle("active", tab === "register");
  document.getElementById("login-tab").classList.toggle("active", tab === "login");
  document.getElementById("register-tab").classList.toggle("active", tab === "register");
  // Clear any messages
  document.getElementById("auth-message").classList.add("hidden");
}

// ============================================
// AUTH: Handle Registration
// ============================================
async function handleRegister() {
  const username = document.getElementById("reg-username").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;

  // Basic client-side validation
  if (!username || !email || !password) {
    return showMessage("Please fill in all fields.");
  }
  if (password.length < 6) {
    return showMessage("Password must be at least 6 characters.");
  }

  try {
    // Send registration data to the backend
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      // If registration failed, show the error message from the server
      return showMessage(data.message || "Registration failed.");
    }

    // Save the token and user info to localStorage
    localStorage.setItem("quizToken", data.token);
    localStorage.setItem("quizUser", JSON.stringify(data.user));

    showMessage("Account created! Welcome to QuizVerse 🎉", "success");

    // Redirect to dashboard after a short delay
    setTimeout(() => {
      setupDashboard(data.user);
      showView("dashboard-view");
    }, 1000);
  } catch (err) {
    showMessage("Network error. Is the server running?");
  }
}

// ============================================
// AUTH: Handle Login
// ============================================
async function handleLogin() {
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    return showMessage("Please fill in all fields.");
  }

  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      return showMessage(data.message || "Login failed.");
    }

    // Save to localStorage
    localStorage.setItem("quizToken", data.token);
    localStorage.setItem("quizUser", JSON.stringify(data.user));

    // Set up and show dashboard
    setupDashboard(data.user);
    showView("dashboard-view");
    loadHistory(); // Load previous scores
  } catch (err) {
    showMessage("Network error. Is the server running?");
  }
}

// ============================================
// AUTH: Logout - clear stored data and go home
// ============================================
function handleLogout() {
  localStorage.removeItem("quizToken");
  localStorage.removeItem("quizUser");
  showView("auth-view");
}

// ============================================
// DASHBOARD: Set up user greeting and name
// ============================================
function setupDashboard(user) {
  document.getElementById("nav-username").textContent = user.username;
  document.getElementById("welcome-name").textContent = user.username;
}

// ============================================
// DASHBOARD: Load and display score history
// ============================================
async function loadHistory() {
  const historyEl = document.getElementById("score-history");

  try {
    const res = await fetch(`${API_URL}/quiz/history`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    const data = await res.json();

    if (!res.ok || !data.history || data.history.length === 0) {
      historyEl.innerHTML = '<p class="no-history">No quizzes taken yet. Start your first one!</p>';
      return;
    }

    // Show the 5 most recent scores
    const recent = data.history.slice(-5).reverse();
    historyEl.innerHTML = recent
      .map((s) => {
        const date = new Date(s.dateTaken).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        return `
          <div class="history-item">
            <div>
              <div class="history-score">${s.score}/${s.totalQuestions}</div>
              <div class="history-date">${date}</div>
            </div>
            <div style="font-size:20px">${s.percentage}%</div>
          </div>`;
      })
      .join("");
  } catch (err) {
    historyEl.innerHTML = '<p class="no-history">Could not load history.</p>';
  }
}

// ============================================
// QUIZ: Fetch questions from server & start
// ============================================
async function startQuiz() {
  // Reset all state
  currentIndex = 0;
  score = 0;
  userAnswers = [];
  stopTimer();

  showView("quiz-view");

  try {
    const res = await fetch(`${API_URL}/quiz/questions`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Could not load questions. Please try again.");
      showView("dashboard-view");
      return;
    }

    questions = data.questions;
    renderQuestion();
  } catch (err) {
    alert("Network error. Is the server running?");
    showView("dashboard-view");
  }
}

// ============================================
// QUIZ: Display the current question
// ============================================
function renderQuestion() {
  const q = questions[currentIndex];
  const letters = ["A", "B", "C", "D"];

  answerSelected = false;

  // Update header info
  document.getElementById("current-q").textContent = currentIndex + 1;
  document.getElementById("total-q").textContent = questions.length;
  document.getElementById("live-score").textContent = score;
  document.getElementById("q-num").textContent = String(currentIndex + 1).padStart(2, "0");
  document.getElementById("question-text").textContent = q.question;

  // Update progress bar width
  const pct = ((currentIndex + 1) / questions.length) * 100;
  document.getElementById("progress-bar").style.width = pct + "%";

  // Hide the "Next" button until an answer is chosen
  document.getElementById("next-btn").classList.add("hidden");

  // Build the 4 option buttons
  const grid = document.getElementById("options-grid");
  grid.innerHTML = q.options
    .map(
      (opt, i) => `
      <button class="option-btn" onclick="selectAnswer(${i})" data-index="${i}">
        <span class="option-letter">${letters[i]}</span>
        ${opt}
      </button>`
    )
    .join("");

  // Start the 30-second countdown
  startTimer();
}

// ============================================
// QUIZ: Handle answer selection
// ============================================
function selectAnswer(selectedIndex) {
  // Don't allow selecting again after an answer is chosen
  if (answerSelected) return;
  answerSelected = true;

  stopTimer(); // Stop the countdown

  const q = questions[currentIndex];
  userAnswers[currentIndex] = selectedIndex; // Store the user's choice

  // Get all option buttons
  const buttons = document.querySelectorAll(".option-btn");

  // Highlight correct and wrong answers
  buttons.forEach((btn) => {
    btn.disabled = true; // Disable all buttons
    const idx = parseInt(btn.dataset.index);
    if (idx === q.answer) {
      btn.classList.add("correct"); // Always highlight the correct one
    } else if (idx === selectedIndex) {
      btn.classList.add("wrong"); // Highlight wrong if user picked it
    }
  });

  // Increment score if correct
  if (selectedIndex === q.answer) {
    score++;
    document.getElementById("live-score").textContent = score;
  }

  // Show the "Next" button after a short delay
  setTimeout(() => {
    document.getElementById("next-btn").classList.remove("hidden");
  }, 400);
}

// ============================================
// QUIZ: Go to next question or finish quiz
// ============================================
function nextQuestion() {
  currentIndex++;

  if (currentIndex < questions.length) {
    renderQuestion();
  } else {
    submitQuiz(); // All questions answered, submit!
  }
}

// ============================================
// TIMER: Start 30-second countdown
// ============================================
function startTimer() {
  timeLeft = 30;
  updateTimerDisplay(timeLeft);

  // Run every 1 second
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay(timeLeft);

    if (timeLeft <= 0) {
      stopTimer();
      // Auto-select "no answer" if time runs out
      if (!answerSelected) {
        userAnswers[currentIndex] = -1; // -1 means no answer
        answerSelected = true;
        // Highlight the correct answer in green
        const buttons = document.querySelectorAll(".option-btn");
        buttons.forEach((btn) => {
          btn.disabled = true;
          if (parseInt(btn.dataset.index) === questions[currentIndex].answer) {
            btn.classList.add("correct");
          }
        });
        setTimeout(() => document.getElementById("next-btn").classList.remove("hidden"), 400);
      }
    }
  }, 1000);
}

// ============================================
// TIMER: Stop the countdown
// ============================================
function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

// ============================================
// TIMER: Update the SVG circle and number display
// The circle uses stroke-dashoffset to animate
// ============================================
function updateTimerDisplay(t) {
  document.getElementById("timer-count").textContent = t;

  // Full circumference of the circle = 2 * pi * r = ~113
  const circumference = 113;
  const offset = circumference - (t / 30) * circumference;
  const circle = document.getElementById("timer-circle");
  circle.style.strokeDashoffset = offset;

  // Change color to red when time is low
  if (t <= 10) {
    circle.style.stroke = "#f87171"; // red
    document.getElementById("timer-count").style.color = "#f87171";
  } else {
    circle.style.stroke = "var(--accent)"; // amber
    document.getElementById("timer-count").style.color = "var(--accent)";
  }
}

// ============================================
// QUIZ: Submit answers to server & show results
// ============================================
async function submitQuiz() {
  stopTimer();
  showView("results-view");

  try {
    const res = await fetch(`${API_URL}/quiz/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ userAnswers }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Error saving score.");
      return;
    }

    renderResults(data);
  } catch (err) {
    alert("Network error submitting results.");
  }
}

// ============================================
// RESULTS: Display the final score page
// ============================================
function renderResults({ score, totalQuestions, percentage, results }) {
  // Update score ring (CSS conic-gradient angle)
  const angle = (percentage / 100) * 360;
  document.getElementById("score-ring").style.setProperty("--score-angle", `${angle}deg`);

  document.getElementById("final-percentage").textContent = `${percentage}%`;
  document.getElementById("final-score").textContent = score;
  document.getElementById("final-total").textContent = totalQuestions;

  // Set title and badge based on performance
  const titleEl = document.getElementById("result-title");
  const badgeEl = document.getElementById("result-badge");

  if (percentage >= 90) {
    titleEl.textContent = "Outstanding! 🏆";
    badgeEl.textContent = "Quiz Master";
    badgeEl.style.cssText = "background: rgba(245,166,35,0.15); color: #f5a623; border: 1px solid rgba(245,166,35,0.3);";
  } else if (percentage >= 70) {
    titleEl.textContent = "Great job! 🎉";
    badgeEl.textContent = "Well Done";
    badgeEl.style.cssText = "background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.3);";
  } else if (percentage >= 50) {
    titleEl.textContent = "Not bad! 😊";
    badgeEl.textContent = "Keep Practicing";
    badgeEl.style.cssText = "background: rgba(99,102,241,0.15); color: #818cf8; border: 1px solid rgba(99,102,241,0.3);";
  } else {
    titleEl.textContent = "Keep trying! 💪";
    badgeEl.textContent = "Try Again";
    badgeEl.style.cssText = "background: rgba(248,113,113,0.15); color: #f87171; border: 1px solid rgba(248,113,113,0.3);";
  }

  // Build the per-question breakdown list
  const listEl = document.getElementById("results-list");
  listEl.innerHTML = results
    .map(
      (r, i) => `
      <div class="result-item ${r.isCorrect ? "correct-item" : "wrong-item"}">
        <div class="q-text">${i + 1}. ${r.question}</div>
        <div class="a-text">
          Your answer: <strong>${r.yourAnswer}</strong> &nbsp;|&nbsp;
          Correct: <strong style="color: var(--success)">${r.correctAnswer}</strong>
          ${r.isCorrect ? " ✅" : " ❌"}
        </div>
      </div>`
    )
    .join("");
}

// ============================================
// INIT: Run when the page first loads
// Check if user is already logged in (has a token)
// ============================================
(function init() {
  const token = getToken();
  const user = JSON.parse(localStorage.getItem("quizUser") || "null");

  if (token && user) {
    // User is already logged in, go straight to dashboard
    setupDashboard(user);
    showView("dashboard-view");
    loadHistory();
  } else {
    // Not logged in, show auth page
    showView("auth-view");
  }
})();
