
import express from "express";

import {
  getWorkshops,
  getWorkshopById,
  createWorkshopOrder,
  verifyWorkshopPayment,
} from "../controllers/workshopController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public workshop APIs
router.get("/", getWorkshops);
router.get("/:id", getWorkshopById);

// Protected payment API
router.post("/:id/create-order", protect, createWorkshopOrder);
router.post(
  "/verify-payment",
  protect,
  verifyWorkshopPayment
);
export default router;
