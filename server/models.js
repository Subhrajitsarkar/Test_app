const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

const questionSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    prompt: { type: String, required: true, trim: true },
    options: { type: [String], required: true, validate: (items) => items.length === 4 },
    correctAnswer: { type: Number, required: true, min: 0, max: 3 },
  },
  { timestamps: true }
);

const resultQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    subject: { type: String, required: true },
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    correctAnswer: { type: Number, required: true },
    selectedAnswer: { type: Number, default: null },
    isCorrect: { type: Boolean, required: true },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    submittedAt: { type: Date, default: Date.now },
    questions: { type: [resultQuestionSchema], required: true },
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.model("User", userSchema),
  Question: mongoose.model("Question", questionSchema),
  Attempt: mongoose.model("Attempt", attemptSchema),
};
