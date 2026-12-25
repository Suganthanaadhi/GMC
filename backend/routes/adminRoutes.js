import express from "express";
import {
  getAdminDashboard,
  getAdminWorkshops,
  createAdminWorkshop,
  updateAdminWorkshop,
  updateAdminWorkshopStatus,
  getAdminWorkshopRegistrations,
  getAdminWorkshopMedia,
  addAdminWorkshopMedia,
  deleteAdminWorkshopMedia,
  getAdminWorkshopSuggestions,
  updateAdminWorkshopSuggestionStatus,
  getAdminMembershipApplications,
updateAdminMembershipApplicationStatus,
getAdminMembershipPlans,
createAdminMembershipPlan,
updateAdminMembershipPlan,
} from "../controllers/adminController.js";

import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { uploadWorkshopBanner } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// All routes in this file require an authenticated admin.
router.use(protect, authorizeRoles("admin"));

// Dashboard
router.get("/dashboard", getAdminDashboard);

// Workshop management
router.get("/workshops", getAdminWorkshops);
router.post("/workshops", uploadWorkshopBanner, createAdminWorkshop);
router.put("/workshops/:id", uploadWorkshopBanner, updateAdminWorkshop);
router.patch("/workshops/:id/status", updateAdminWorkshopStatus);

// Workshop registrations
router.get("/workshop-registrations", getAdminWorkshopRegistrations);

// Workshop media references
router.get("/workshops/:id/media", getAdminWorkshopMedia);
router.post("/workshops/:id/media", addAdminWorkshopMedia);
router.delete(
  "/workshops/:id/media/:mediaId",
  deleteAdminWorkshopMedia
);

// Workshop suggestions
router.get("/workshop-suggestions", getAdminWorkshopSuggestions);
router.patch(
  "/workshop-suggestions/:id/status",
  updateAdminWorkshopSuggestionStatus
);

// Membership application management
router.get(
  "/membership-applications",
  getAdminMembershipApplications
);

router.patch(
  "/membership-applications/:id/status",
  updateAdminMembershipApplicationStatus
);

// Membership plan management
router.get(
  "/membership-plans",
  getAdminMembershipPlans
);

router.post(
  "/membership-plans",
  createAdminMembershipPlan
);

router.put(
  "/membership-plans/:id",
  updateAdminMembershipPlan
);

export default router;