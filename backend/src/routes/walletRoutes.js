const express = require("express");
const { authorize, protect } = require("../middleware/auth");
const { getWallet, topUpWallet, payForBooking } = require("../controllers/walletController");

const router = express.Router();

router.use(protect, authorize("customer"));
router.get("/", getWallet);
router.post("/topup", topUpWallet);
router.post("/pay", payForBooking);

module.exports = router;
