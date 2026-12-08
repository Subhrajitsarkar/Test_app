require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const requireAuth = require("./auth");
const connectToDatabase = require("./db");
const { User, Question, Attempt } = require("./models");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

function createToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

app.post("/api/auth/signup", async (req, res, next) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const hasEmailFormat = email.includes("@") && email.includes(".");
    if (!name || name.length > 80 || !hasEmailFormat || password.length < 8) {
      return res.status(400).json({ message: "Enter your name, a valid email, and a password of at least 8 characters." });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: "An account with that email already exists." });

    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: createToken(user.id), user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An account with that email already exists." });
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "That email and password combination doesn't look right." });
    }
    res.json({ token: createToken(user.id), user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email } });
});

app.get("/api/test/questions", requireAuth, async (req, res, next) => {
  try {
    const questions = await Question.aggregate([{ $sample: { size: 10 } }]);
    if (questions.length < 10) {
      return res.status(503).json({ message: "The question bank needs at least 10 questions before a test can begin." });
    }
    res.json({
      questions: questions.map(({ _id, subject, prompt, options }) => ({ id: _id, subject, prompt, options })),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/test/submit", requireAuth, async (req, res, next) => {
  try {
    const answers = req.body.answers;
    if (!Array.isArray(answers) || answers.length !== 10) {
      return res.status(400).json({ message: "A test submission must include answers for all 10 questions." });
    }

    const ids = answers.map((answer) => answer.questionId);
    if (new Set(ids).size !== 10 || ids.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({ message: "The submitted question list is invalid." });
    }

    const questions = await Question.find({ _id: { $in: ids } });
    if (questions.length !== 10) return res.status(400).json({ message: "One or more questions are no longer available." });
    const questionMap = new Map(questions.map((question) => [question.id, question]));
    const results = [];

    for (const answer of answers) {
      const question = questionMap.get(answer.questionId);
      const selectedAnswer = answer.selectedAnswer;
      if (selectedAnswer !== null && (!Number.isInteger(selectedAnswer) || selectedAnswer < 0 || selectedAnswer >= question.options.length)) {
        return res.status(400).json({ message: "An answer choice is invalid." });
      }
      results.push({
        questionId: question._id,
        subject: question.subject,
        prompt: question.prompt,
        options: question.options,
        correctAnswer: question.correctAnswer,
        selectedAnswer,
        isCorrect: selectedAnswer === question.correctAnswer,
      });
    }

    const score = results.filter((result) => result.isCorrect).length;
    const attempt = await Attempt.create({ user: req.user._id, score, total: results.length, questions: results });
    res.status(201).json({
      attempt: {
        id: attempt.id,
        score: attempt.score,
        total: attempt.total,
        submittedAt: attempt.submittedAt,
        questions: attempt.questions,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/test/history", requireAuth, async (req, res, next) => {
  try {
    const attempts = await Attempt.find({ user: req.user._id })
      .sort({ submittedAt: -1 })
      .limit(50)
      .select("_id score total submittedAt");
    res.json({ attempts: attempts.map((attempt) => ({ id: attempt.id, score: attempt.score, total: attempt.total, submittedAt: attempt.submittedAt })) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/test/history/:id", requireAuth, async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id });
    if (!attempt) return res.status(404).json({ message: "That test attempt could not be found." });
    res.json({
      attempt: {
        id: attempt.id,
        score: attempt.score,
        total: attempt.total,
        submittedAt: attempt.submittedAt,
        questions: attempt.questions,
      },
    });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "That test attempt could not be found." });
    next(error);
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found." });
});

const clientBuild = path.join(__dirname, "..", "dist");
app.use(express.static(clientBuild));
app.get("*", (req, res, next) => {
  res.sendFile(path.join(clientBuild, "index.html"), (error) => {
    if (error) next(error);
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

async function start() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error("Set MONGODB_URI and JWT_SECRET in your .env file before starting the server.");
  }
  await connectToDatabase();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API listening on port ${port}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
