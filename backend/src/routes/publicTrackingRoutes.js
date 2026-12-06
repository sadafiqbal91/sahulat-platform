const express = require("express");
const { getPublicTracking } = require("../controllers/publicTrackingController");

const router = express.Router();

router.get("/:trackingNumber", getPublicTracking);

module.exports = router;
