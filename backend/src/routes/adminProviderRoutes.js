const express = require("express");
const { authorize, protect } = require("../middleware/auth");
const {
  listProviderApplications,
  verifyProvider,
  rejectProvider,
} = require("../controllers/providerController");

const router = express.Router();
router.use(protect, authorize("admin"));
router.get("/", listProviderApplications);
router.patch("/:id/verify", verifyProvider);
router.patch("/:id/reject", rejectProvider);

module.exports = router;
