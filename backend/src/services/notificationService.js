const Notification = require("../models/Notification");
const { getIO } = require("../sockets");

async function createAndEmit({ userId, type, message, bookingId }) {
  const notificationData = {
    user: userId,
    type,
    message,
  };
  if (bookingId) notificationData.booking = bookingId;

  const notification = await Notification.create(notificationData);
  getIO().to(`user:${userId}`).emit("notification:new", notification);
  return notification;
}

function emitBookingUpdated({ booking, historyEntry, paymentStatus, paidAt }) {
  const payload = {
    bookingId: String(booking._id),
    status: booking.status,
    historyEntry: historyEntry || null,
  };
  if (paymentStatus) payload.paymentStatus = paymentStatus;
  if (paidAt) payload.paidAt = paidAt;

  const io = getIO();
  const customerRoom = `user:${booking.customer}`;
  io.to(customerRoom).emit("booking:updated", payload);

  if (booking.provider) {
    const providerRoom = `user:${booking.provider}`;
    if (providerRoom !== customerRoom) {
      io.to(providerRoom).emit("booking:updated", payload);
    }
  }
}

module.exports = { createAndEmit, emitBookingUpdated };
