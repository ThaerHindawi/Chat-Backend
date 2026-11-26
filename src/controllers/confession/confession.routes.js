const express = require("express");
const router = express.Router();

const confessionController = require("./confession.controller");
const accessControl = require("../../middleware/accessLevelsAPI");
const blockedUser = require("../../middleware/blockedUser");
const requireVerified = require("../../middleware/requireVerified");
const { isAuthorized } = require("../../middleware/auth/passport.auth");
const upload = require("../../middleware/fileUploads");

// ==================== PUBLIC ROUTES (no auth required) ====================

// Get all confessions
router.get("/", confessionController.getConfessions);

// Get all categories
router.get("/categories", confessionController.getCategories);

// Get category by name
router.get("/categories/name/:name", confessionController.getCategoryByName);

// Get confessions by category ID
router.get("/category/:categoryId", confessionController.getConfessionsByCategory);

// ==================== SUPER ADMIN ROUTES (category management) ====================

// Create category (super admin only)
router.post(
  "/categories",
  isAuthorized,
  blockedUser,
  accessControl.superAdmin,
  confessionController.createCategory
);

// Update category (super admin only)
router.put(
  "/categories/:id",
  isAuthorized,
  blockedUser,
  accessControl.superAdmin,
  confessionController.updateCategory
);

// Delete category (super admin only)
router.delete(
  "/categories/:id",
  isAuthorized,
  blockedUser,
  accessControl.superAdmin,
  confessionController.deleteCategory
);

// Update any confession (super admin only)
router.put(
  "/admin/:id",
  isAuthorized,
  blockedUser,
  accessControl.superAdmin,
  upload("confessions").single("photo"),
  confessionController.adminUpdateConfession
);

// Get single confession (increments view count)
router.get("/:id", confessionController.getConfession);

// Get comments for confession (public, paginated)
router.get("/:id/comments", confessionController.getComments);

// Get single comment (public)
router.get("/:id/comments/:commentId", confessionController.getComment);

// ==================== AUTHENTICATED ROUTES (guest+) ====================

// Get user's own confessions
router.get(
  "/user/my",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  confessionController.getMyConfessions
);

// Create confession (with optional photo upload)
// router.post(
//   "/",
//   isAuthorized,
//   blockedUser,
//   accessControl.guest,
//   upload("confessions").single("photo"),
//   confessionController.createConfession
// );

// Update confession (author only)
// router.put(
//   "/:id",
//   isAuthorized,
//   blockedUser,
//   accessControl.guest,
//   upload("confessions").single("photo"),
//   confessionController.updateConfession
// );

// Delete confession (author or admin)
router.delete(
  "/:id",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.deleteConfession
);

// Like confession
router.post(
  "/:id/like",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.likeConfession
);

// Unlike confession
router.delete(
  "/:id/like",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.unlikeConfession
);

// Dislike confession
router.post(
  "/:id/dislike",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.dislikeConfession
);

// Undislike confession
router.delete(
  "/:id/dislike",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.undislikeConfession
);

// Add comment to confession
router.post(
  "/:id/comments",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.addComment
);

// Delete comment from confession
router.delete(
  "/:id/comments/:commentId",
  isAuthorized,
  blockedUser,
  requireVerified,
  accessControl.guest,
  confessionController.deleteComment
);

module.exports = router;
