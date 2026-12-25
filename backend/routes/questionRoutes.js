
import express from "express";

import {
  getQuestions,
  getQuestionById,
  createQuestion,
  createAnswer,
} from "../controllers/questionsController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: browse questions
router.get("/", getQuestions);

// Public: view one question and its answers
router.get("/:questionId", getQuestionById);

// Protected: posting requires login
router.post("/", protect, createQuestion);
router.post("/:questionId/answers", protect, createAnswer);

export default router;
