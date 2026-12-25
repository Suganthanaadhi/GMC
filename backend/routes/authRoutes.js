import express from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  googleLogin,
  refresh,
  logout,
  getCurrentUser,
  updateProfile,
} from "../controllers/authControllers.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
  },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleLogin);

router.post("/refresh", refresh);
router.post("/logout", logout);

router.get("/me", protect, getCurrentUser);

router.put("/profile", protect, updateProfile);

export default router;