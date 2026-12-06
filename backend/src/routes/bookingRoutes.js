const express = require("express");
const { authorize, protect } = require("../middleware/auth");
const {
  createBooking,
  listMyBookings,
  listAssignedBookings,
  getBooking,
  changeBookingStatus,
  getReceipt,
} = require("../controllers/bookingController");

const router = express.Router();

router.post("/", protect, authorize("customer"), createBooking);
router.get("/my", protect, authorize("customer"), listMyBookings);
router.get("/assigned", protect, authorize("provider"), listAssignedBookings);
router.get("/:id/receipt", protect, authorize("customer", "provider", "admin"), getReceipt);
router.get("/:id", protect, authorize("customer", "provider", "admin"), getBooking);
router.patch("/:id/status", protect, authorize("customer", "provider", "admin"), changeBookingStatus);

module.exports = router;
