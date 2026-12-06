const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const User = require("../models/User");

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function findExistingTransaction(userId, idempotencyKey) {
  const transaction = await Transaction.findOne({ idempotencyKey });
  if (!transaction) return null;
  if (String(transaction.user) !== String(userId)) {
    throw httpError(409, "This Idempotency-Key has already been used");
  }
  return transaction;
}

function transactionResponse(transaction, walletBalance = transaction.balanceAfter) {
  return {
    success: true,
    transaction,
    walletBalance,
    replayed: true,
  };
}

async function topUp({ userId, amount, idempotencyKey }) {
  const existing = await findExistingTransaction(userId, idempotencyKey);
  if (existing) return transactionResponse(existing);

  const session = await mongoose.startSession();
  let transaction;
  let walletBalance;
  try {
    await session.withTransaction(async () => {
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $inc: { walletBalance: amount } },
        { new: true, session }
      );
      if (!updatedUser) throw httpError(404, "User not found");
      walletBalance = updatedUser.walletBalance;

      const [created] = await Transaction.create(
        [{
          user: userId,
          amount,
          type: "credit",
          idempotencyKey,
          status: "success",
          balanceAfter: walletBalance,
        }],
        { session }
      );
      transaction = created;
    });
    return { success: true, transaction, walletBalance, replayed: false };
  } catch (error) {
    const replay = await findExistingTransaction(userId, idempotencyKey);
    if (replay) return transactionResponse(replay);
    if (error.code === 11000) throw httpError(409, "This Idempotency-Key has already been used");
    throw error;
  } finally {
    await session.endSession();
  }
}

async function payForBooking({ userId, bookingId, idempotencyKey }) {
  const existing = await findExistingTransaction(userId, idempotencyKey);
  if (existing) return transactionResponse(existing);
  if (!mongoose.isValidObjectId(bookingId)) {
    throw httpError(400, "Invalid booking id");
  }

  const session = await mongoose.startSession();
  let transaction;
  let walletBalance;
  let paidBooking;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: bookingId,
        customer: userId,
      }).session(session);
      if (!booking) throw httpError(404, "Booking not found");
      if (booking.status === "Cancelled") {
        throw httpError(400, "Cancelled bookings cannot be paid");
      }
      if (booking.paymentStatus !== "unpaid") {
        throw httpError(400, "This booking has already been paid");
      }

      const updatedUser = await User.findOneAndUpdate(
        { _id: userId, walletBalance: { $gte: booking.price } },
        { $inc: { walletBalance: -booking.price } },
        { new: true, session }
      );
      if (!updatedUser) throw httpError(400, "Insufficient wallet balance");
      walletBalance = updatedUser.walletBalance;

      const [created] = await Transaction.create(
        [{
          user: userId,
          booking: booking._id,
          amount: booking.price,
          type: "debit",
          idempotencyKey,
          status: "success",
          balanceAfter: walletBalance,
        }],
        { session }
      );

      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          customer: userId,
          paymentStatus: "unpaid",
          status: { $ne: "Cancelled" },
        },
        {
          $set: {
            paymentStatus: "paid",
            paidAt: new Date(),
            transaction: created._id,
          },
        },
        { new: true, session, runValidators: true }
      );
      if (!updatedBooking) throw httpError(409, "Booking changed while payment was processing");
      transaction = created;
      paidBooking = updatedBooking;
    });
    return { success: true, transaction, walletBalance, replayed: false, booking: paidBooking };
  } catch (error) {
    const replay = await findExistingTransaction(userId, idempotencyKey);
    if (replay) return transactionResponse(replay);
    if (error.code === 11000) throw httpError(409, "This Idempotency-Key has already been used");
    throw error;
  } finally {
    await session.endSession();
  }
}

module.exports = { topUp, payForBooking };
