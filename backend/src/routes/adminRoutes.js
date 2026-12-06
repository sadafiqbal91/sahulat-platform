const express = require("express");
const { getAdminStats, listAdminBookings } = require("../controllers/adminController");
const { authorize, protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("admin"));
router.get("/stats", getAdminStats);
router.get("/bookings", listAdminBookings);

module.exports = router;
