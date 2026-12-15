# 🧠 QuizVerse — Quiz Web Application

A full-stack quiz application built with **HTML/CSS/JS**, **Node.js + Express**, and **MongoDB**.

---

## 📁 Project Structure

```
quiz-app/
│
├── backend/                    ← Node.js + Express server
│   ├── models/
│   │   └── User.js             ← MongoDB User schema (stores users & scores)
│   ├── routes/
│   │   ├── auth.js             ← Register & Login routes
│   │   └── quiz.js             ← Quiz questions & score submission routes
│   ├── middleware/
│   │   └── authMiddleware.js   ← JWT token verification
│   ├── server.js               ← Main entry point
│   ├── .env.example            ← Environment variable template
│   └── package.json
│
└── frontend/                   ← Static HTML/CSS/JS
    ├── index.html              ← Single HTML page (all views)
    ├── css/
    │   └── style.css           ← All styles
    └── js/
        └── app.js              ← All frontend logic
```

---

## ✅ Features

- **Register & Login** with password hashing (bcrypt)
- **JWT authentication** (token stored in localStorage)
- **10 multiple-choice questions** with 4 options each
- **30-second countdown timer** per question (animated SVG ring)
- **Live score counter** during the quiz
- **Auto-advance** if timer runs out
- **Detailed results page** with per-question breakdown
- **Score history** saved to MongoDB and displayed on dashboard
- **Clean, responsive UI** (dark theme with amber accents)

---

## 🛠️ Setup Instructions

### Step 1 — Install Prerequisites

Make sure you have these installed:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB](https://www.mongodb.com/try/download/community) (local) OR a free [MongoDB Atlas](https://cloud.mongodb.com/) account

---

### Step 2 — Set Up the Backend

```bash
# Navigate to the backend folder
cd quiz-app/backend

# Install all dependencies
npm install

# Create your environment variables file
cp .env.example .env
```

Now open `.env` and fill in your values:

```
MONGO_URI=mongodb://localhost:27017/quizapp
JWT_SECRET=pick_any_long_random_string_here
PORT=5000
```

> 💡 If using MongoDB Atlas, replace MONGO_URI with your Atlas connection string.

---

### Step 3 — Start the Backend Server

```bash
# From the backend/ folder:

# Option A: Normal start
node server.js

# Option B: Auto-restart on file changes (recommended during development)
npm run dev
```

You should see:
```
✅ Connected to MongoDB successfully
🚀 Server is running on http://localhost:5000
```

---

### Step 4 — Open the Frontend

The backend already serves the frontend! Just open your browser and go to:

```
http://localhost:5000
```

That's it! The Node server serves the `frontend/` folder as static files.

---

## 🔌 API Endpoints Reference

| Method | Route | Auth? | Description |
|--------|-------|-------|-------------|
| POST | `/api/auth/register` | No | Create new account |
| POST | `/api/auth/login` | No | Login and get JWT token |
| GET | `/api/quiz/questions` | Yes | Get 10 questions (no answers) |
| POST | `/api/quiz/submit` | Yes | Submit answers, get score |
| GET | `/api/quiz/history` | Yes | Get past scores for logged-in user |

---

## 🗄️ Database Schema

### User Model (`models/User.js`)

```
User {
  username:    String (unique, required)
  email:       String (unique, required)
  password:    String (hashed with bcrypt)
  quizScores: [{
    score:          Number
    totalQuestions: Number
    percentage:     Number
    dateTaken:      Date
  }]
  createdAt:   Date (auto)
  updatedAt:   Date (auto)
}
```

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Fonts | Google Fonts (Syne + DM Sans) |

---

## 🚀 Adding More Questions

Open `backend/routes/quiz.js` and add entries to the `questions` array:

```js
{
  id: 11,
  question: "Your question here?",
  options: ["Option A", "Option B", "Option C", "Option D"],
  answer: 0  // Index of the correct option (0 = A, 1 = B, 2 = C, 3 = D)
}
```

---

## 💡 Tips for Development

- Use `npm run dev` (nodemon) so the server auto-restarts when you change backend files
- Open browser DevTools → Network tab to see API calls
- Check the terminal for error messages if something doesn't work
- MongoDB Compass is a great GUI to view your database

---

## 📝 College Project Notes

This project demonstrates:
- **RESTful API design** (Express routes)
- **Database modeling** (Mongoose schemas)
- **Authentication flow** (Register → Hash password → Store → Login → Compare → JWT)
- **Protected routes** (middleware pattern)
- **Frontend-backend communication** (fetch API)
- **Single Page Application** pattern (view switching without page reloads)
