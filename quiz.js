// ============================================
// routes/quiz.js - Quiz Questions & Score Routes
// ============================================

const express = require("express");
const router = express.Router();
const User = require("./User");
const jwt = require("jsonwebtoken");
const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};
// ============================================
// Quiz Questions Bank
// 10 General Knowledge questions
// Each has: id, question, 4 options, correct answer index (0-based)
// ============================================
const questions = [
  {
    id: 1,
    question: "What is the capital of France?",
    options: ["London", "Berlin", "Paris", "Madrid"],
    answer: 2, // "Paris" is at index 2
  },
  {
    id: 2,
    question: "Which planet is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Saturn"],
    answer: 1,
  },
  {
    id: 3,
    question: "What is the largest ocean on Earth?",
    options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
    answer: 3,
  },
  {
    id: 4,
    question: "Who wrote the play 'Romeo and Juliet'?",
    options: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"],
    answer: 1,
  },
  {
    id: 5,
    question: "What is the chemical symbol for water?",
    options: ["O2", "CO2", "H2O", "NaCl"],
    answer: 2,
  },
  {
    id: 6,
    question: "How many continents are there on Earth?",
    options: ["5", "6", "7", "8"],
    answer: 2,
  },
  {
    id: 7,
    question: "What is the speed of light (approximately)?",
    options: ["300,000 km/s", "150,000 km/s", "450,000 km/s", "600,000 km/s"],
    answer: 0,
  },
  {
    id: 8,
    question: "Which country invented the internet's World Wide Web?",
    options: ["USA", "Japan", "UK", "Germany"],
    answer: 2, // Tim Berners-Lee (British) invented WWW
  },
  {
    id: 9,
    question: "What is the largest mammal in the world?",
    options: ["African Elephant", "Blue Whale", "Giraffe", "Polar Bear"],
    answer: 1,
  },
  {
    id: 10,
    question: "Which programming language is known as the language of the web?",
    options: ["Python", "Java", "C++", "JavaScript"],
    answer: 3,
  },
];

// ============================================
// GET /api/quiz/questions
// Returns questions WITHOUT the correct answers
// (answers are hidden from the client for security)
// Protected: user must be logged in
// ============================================
router.get("/questions", protect, (req, res) => {
  // Send questions without the "answer" field
  const questionsForClient = questions.map(({ id, question, options }) => ({
    id,
    question,
    options,
  }));

  res.status(200).json({ questions: questionsForClient });
});

// ============================================
// POST /api/quiz/submit
// Receives user's answers, calculates score, saves to DB
// Protected: user must be logged in
// ============================================
router.post("/submit", protect, async (req, res) => {
  // userAnswers = array of answer indices, e.g., [2, 1, 3, 0, ...]
  const { userAnswers } = req.body;

  if (!userAnswers || !Array.isArray(userAnswers)) {
    return res.status(400).json({ message: "Invalid answers format." });
  }

  // Calculate the score by comparing user answers to correct answers
  let score = 0;
  const results = questions.map((q, index) => {
    const isCorrect = userAnswers[index] === q.answer;
    if (isCorrect) score++;
    return {
      question: q.question,
      yourAnswer: q.options[userAnswers[index]] || "Not answered",
      correctAnswer: q.options[q.answer],
      isCorrect,
    };
  });

  const totalQuestions = questions.length;
  const percentage = Math.round((score / totalQuestions) * 100);

  try {
    // Save the score to the user's record in the database
    await User.findByIdAndUpdate(req.userId, {
      $push: {
        quizScores: { score, totalQuestions, percentage },
      },
    });

    // Send results back to the client
    res.status(200).json({
      score,
      totalQuestions,
      percentage,
      results, // Detailed breakdown of each question
    });
  } catch (error) {
    console.error("Submit error:", error);
    res.status(500).json({ message: "Error saving score." });
  }
});

// ============================================
// GET /api/quiz/history
// Returns a user's past quiz scores
// Protected: user must be logged in
// ============================================
router.get("/history", protect, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("username quizScores");
    res.status(200).json({ username: user.username, history: user.quizScores });
  } catch (error) {
    res.status(500).json({ message: "Error fetching history." });
  }
});

module.exports = router;
