require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// Create app FIRST
const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// Import routes AFTER app is created
const authRoutes = require("./auth");
const quizRoutes = require("./quiz");

// Use routes
app.use("/api/auth", authRoutes);
app.use("/api/quiz", quizRoutes);

// Serve frontend
app.use(express.static(path.join(__dirname, ".")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Database
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB error:", err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
