const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const { createAndEmit, emitBookingUpdated } = require("./notificationService");

const providerTransitions = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way"],
  "On the way": ["In Progress"],
  "In Progress": ["Completed"],
};

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function canChangeStatus(booking, actor, nextStatus) {
  if (actor.role === "admin") {
    return nextStatus === "Cancelled" &&
      booking.status !== "Completed" &&
      booking.status !== "Cancelled";
  }
  if (actor.role === "provider") {
    return String(booking.provider) === String(actor.id) &&
      (providerTransitions[booking.status] || []).includes(nextStatus);
  }
  if (actor.role === "customer") {
    return String(booking.customer) === String(actor.id) &&
      nextStatus === "Cancelled" &&
      ["Requested", "Accepted"].includes(booking.status);
  }
  return false;
}

async function changeStatus({ bookingId, actor, status, note }) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw httpError(400, "Invalid booking id");
  }
  const booking = await Booking.findById(bookingId);
  if (!booking) throw httpError(404, "Booking not found");

  if (!canChangeStatus(booking, actor, status)) {
    const ownsBooking =
      actor.role === "admin" ||
      actor.role === "customer" && String(booking.customer) === String(actor.id) ||
      actor.role === "provider" && String(booking.provider) === String(actor.id);
    if (!ownsBooking) throw httpError(403, "You are not allowed to update this booking");
    throw httpError(400, `Cannot change booking status from "${booking.status}" to "${status}"`);
  }

  const session = await mongoose.startSession();
  let updatedBooking;
  try {
    await session.withTransaction(async () => {
      const currentBooking = await Booking.findById(booking._id).session(session);
      if (!currentBooking || currentBooking.status !== booking.status) {
        throw httpError(409, "Booking status changed. Refresh and try again.");
      }
      if (!canChangeStatus(currentBooking, actor, status)) {
        throw httpError(400, `Cannot change booking status from "${currentBooking.status}" to "${status}"`);
      }

      updatedBooking = await Booking.findOneAndUpdate(
        { _id: currentBooking._id, status: currentBooking.status },
        {
          $set: { status },
          $push: {
            statusHistory: {
              status,
              changedBy: actor.id,
              changedByRole: actor.role,
              note: typeof note === "string" ? note.trim() : undefined,
              at: new Date(),
            },
          },
        },
        { new: true, runValidators: true, session }
      );

      if (!updatedBooking) {
        throw httpError(409, "Booking status changed. Refresh and try again.");
      }

      if (status === "Cancelled" && currentBooking.paymentStatus === "paid") {
        const refundKey = `booking-refund:${currentBooking._id}`;
        const existingRefund = await Transaction.findOne({ idempotencyKey: refundKey }).session(session);
        if (!existingRefund) {
          const refundedUser = await User.findByIdAndUpdate(
            currentBooking.customer,
            { $inc: { walletBalance: currentBooking.price } },
            { new: true, session }
          );
          if (!refundedUser) throw httpError(404, "Booking customer not found");

          await Transaction.create(
            [{
              user: currentBooking.customer,
              booking: currentBooking._id,
              amount: currentBooking.price,
              type: "credit",
              idempotencyKey: refundKey,
              status: "success",
              balanceAfter: refundedUser.walletBalance,
            }],
            { session }
          );
        }
      }
    });

    const historyEntry = updatedBooking.statusHistory[updatedBooking.statusHistory.length - 1];
    const recipientId = actor.role === "provider"
      ? updatedBooking.customer
      : updatedBooking.provider;
    if (recipientId) {
      await createAndEmit({
        userId: recipientId,
        type: "booking_status",
        message: `Booking ${updatedBooking.trackingNumber} status changed to ${status}.`,
        bookingId: updatedBooking._id,
      });
    }
    emitBookingUpdated({ booking: updatedBooking, historyEntry });
    return updatedBooking;
  } finally {
    await session.endSession();
  }
}

module.exports = { changeStatus };
