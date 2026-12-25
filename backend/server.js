import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

dotenv.config();
import adminRoutes from "./routes/adminRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import workshopRoutes from "./routes/workshopRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { testDatabaseConnection } from "./config/db.js";
import membershipRoutes from "./routes/membershipRoutes.js";
import path from "path";
// import {
//   handleRazorpayWebhook,
// } from "./controllers/razorpayWebhookController.js";

const app = express();

app.use(
  "/uploads",
  express.static(path.resolve("uploads"))
);
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Razorpay webhook MUST receive the raw body.
// Keep this route before express.json().
// app.post(
//   "/api/webhooks/razorpay",
//   express.raw({ type: "application/json" }),
//   handleRazorpayWebhook
// );

// Normal API middleware
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/workshops", workshopRoutes);
app.use("/api/membership", membershipRoutes);
app.use("/api/admin", adminRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error("API Error:", err);

  res.status(err.statusCode || 500).json({
    success: false,
    message:
      err.statusCode && err.statusCode < 500
        ? err.message
        : "Internal server error",
  });
});

// Health endpoints
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Global Minds Club API is running!",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is healthy",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await testDatabaseConnection();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();