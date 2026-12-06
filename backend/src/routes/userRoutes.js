const express = require("express");
const { protect, authorize, ownerOrAdmin } = require("../middleware/auth");
const { listUsers, getUserById } = require("../controllers/userController");

const router = express.Router();

router.get("/", protect, authorize("admin"), listUsers);
router.get("/:id", protect, ownerOrAdmin((req) => req.params.id), getUserById);

module.exports = router;
