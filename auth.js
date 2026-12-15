// ============================================
// routes/auth.js - Register & Login Routes
// ============================================

const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs"); // For hashing passwords
const jwt = require("jsonwebtoken"); // For creating tokens
const User = require("./User");

// ---- HELPER: Generate a JWT Token ----
// Takes a user ID and returns a signed token valid for 7 days
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// ============================================
// POST /api/auth/register
// Creates a new user account
// ============================================
router.post("/register", async (req, res) => {
  // Extract data from request body
  const { username, email, password } = req.body;

  try {
    // 1. Validate that all fields are provided
    if (!username || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields." });
    }

    // 2. Check if email is already registered
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: "Email is already registered." });
    }

    // 3. Check if username is already taken
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({ message: "Username is already taken." });
    }

    // 4. Hash the password before saving (never store plain text passwords!)
    // bcrypt.hash(password, saltRounds) - higher saltRounds = more secure but slower
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Create the new user in the database
    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // 6. Send back success response with a token
    res.status(201).json({
      message: "Registration successful!",
      token: generateToken(newUser._id),
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ============================================
// POST /api/auth/login
// Authenticates an existing user
// ============================================
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Validate fields
    if (!email || !password) {
      return res.status(400).json({ message: "Please fill in all fields." });
    }

    // 2. Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    // 3. Compare submitted password with stored hashed password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    // 4. Send back success response with token
    res.status(200).json({
      message: "Login successful!",
      token: generateToken(user._id),
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;
