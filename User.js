// ============================================
// models/User.js - MongoDB Schema for Users
// ============================================

const mongoose = require("mongoose");

// Define the structure of a User document in MongoDB
const userSchema = new mongoose.Schema(
  {
    // Username: required, must be unique
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true, // Removes extra whitespace
      minlength: [3, "Username must be at least 3 characters"],
    },

    // Email: required, must be unique
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true, // Stores email in lowercase
    },

    // Password: will be stored as a hashed value (never plain text!)
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },

    // Quiz scores history - an array of score records
    quizScores: [
      {
        score: { type: Number },          // Number of correct answers
        totalQuestions: { type: Number }, // Total questions in the quiz
        percentage: { type: Number },     // Score as a percentage
        dateTaken: { type: Date, default: Date.now }, // When the quiz was taken
      },
    ],
  },
  {
    // Automatically adds createdAt and updatedAt timestamps
    timestamps: true,
  }
);

// Export the model so we can use it in other files
module.exports = mongoose.model("User", userSchema);
