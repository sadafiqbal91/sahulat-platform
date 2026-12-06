const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const walletService = require("../services/walletService");
const { createAndEmit, emitBookingUpdated } = require("../services/notificationService");

function getIdempotencyKey(req) {
  const key = req.get("Idempotency-Key");
  if (!key || !key.trim() || key.length > 128) {
    return null;
  }
  return key.trim();
}

async function getWallet(req, res, next) {
  try {
    const [user, transactions] = await Promise.all([
      User.findById(req.user.id).select("walletBalance"),
      Transaction.find({ user: req.user.id })
        .select("booking amount type status createdAt")
        .populate("booking", "trackingNumber")
        .sort({ createdAt: -1 })
        .limit(20),
    ]);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({
      success: true,
      walletBalance: user.walletBalance,
      transactions,
    });
  } catch (error) {
    next(error);
  }
}

async function topUpWallet(req, res, next) {
  try {
    const idempotencyKey = getIdempotencyKey(req);
    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key header is required",
      });
    }
    const { amount } = req.body;
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 100 || amount > 10000) {
      return res.status(400).json({
        success: false,
        message: "Top-up amount must be between 100 and 10000",
      });
    }

    const result = await walletService.topUp({
      userId: req.user.id,
      amount,
      idempotencyKey,
    });
    return res.json(result);
  } catch (error) {
    next(error);
  }
}

async function payForBooking(req, res, next) {
  try {
    const idempotencyKey = getIdempotencyKey(req);
    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key header is required",
      });
    }
    if (!mongoose.isValidObjectId(req.body.bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid booking id" });
    }

    const result = await walletService.payForBooking({
      userId: req.user.id,
      bookingId: req.body.bookingId,
      idempotencyKey,
    });
    const { booking, ...response } = result;
    if (!result.replayed && booking && booking.provider) {
      await createAndEmit({
        userId: booking.provider,
        type: "payment_received",
        message: `Payment of PKR ${booking.price} received for booking ${booking.trackingNumber}.`,
        bookingId: booking._id,
      });
      emitBookingUpdated({
        booking,
        historyEntry: null,
        paymentStatus: "paid",
        paidAt: booking.paidAt,
      });
    }
    return res.json(response);
  } catch (error) {
    next(error);
  }
}

module.exports = { getWallet, topUpWallet, payForBooking };
