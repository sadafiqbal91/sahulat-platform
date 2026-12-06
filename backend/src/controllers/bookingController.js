const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const ProviderProfile = require("../models/ProviderProfile");
const Service = require("../models/Service");
const User = require("../models/User");
const generateTrackingNumber = require("../utils/generateTrackingNumber");
const bookingService = require("../services/bookingService");
const { createAndEmit } = require("../services/notificationService");
const { getIO } = require("../sockets");

async function createBooking(req, res, next) {
  try {
    const { serviceId, providerId, address, area, scheduledAt, notes } = req.body;
    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ success: false, message: "Invalid service id" });
    }
    if (!mongoose.isValidObjectId(providerId)) {
      return res.status(400).json({ success: false, message: "Invalid provider id" });
    }
    if (typeof address !== "string" || !address.trim()) {
      return res.status(400).json({ success: false, message: "Address is required" });
    }
    if (typeof area !== "string" || !area.trim()) {
      return res.status(400).json({ success: false, message: "Area is required" });
    }
    const date = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(date.getTime()) || date <= new Date()) {
      return res.status(400).json({ success: false, message: "scheduledAt must be a future date and time" });
    }
    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({ success: false, message: "Notes must be a string" });
    }

    const [service, providerProfile] = await Promise.all([
      Service.findOne({ _id: serviceId, isActive: true }),
      ProviderProfile.findOne({ user: providerId, verificationStatus: "verified" }),
    ]);
    if (!service) {
      return res.status(404).json({ success: false, message: "Active service not found" });
    }
    if (!providerProfile) {
      return res.status(404).json({ success: false, message: "Verified provider not found" });
    }
    const provider = await User.findOne({ _id: providerId, role: "provider", isActive: true }).select("_id");
    if (!provider) {
      return res.status(404).json({ success: false, message: "Verified provider not found" });
    }
    if (providerProfile.category !== service.category) {
      return res.status(400).json({
        success: false,
        message: "The provider's category does not match the selected service",
      });
    }

    const trackingNumber = await generateTrackingNumber();
    const booking = await Booking.create({
      trackingNumber,
      customer: req.user.id,
      provider: provider._id,
      service: service._id,
      address: address.trim(),
      area: area.trim(),
      scheduledAt: date,
      notes: notes?.trim(),
      price: service.basePrice,
      status: "Requested",
      statusHistory: [{
        status: "Requested",
        changedBy: req.user.id,
        changedByRole: req.user.role,
        note: "Booking requested",
        at: new Date(),
      }],
    });
    await createAndEmit({
      userId: provider._id,
      type: "booking_new",
      message: `New booking ${booking.trackingNumber} for ${service.name}.`,
      bookingId: booking._id,
    });
    getIO().to(`user:${provider._id}`).emit("booking:new", {
      bookingId: String(booking._id),
      trackingNumber: booking.trackingNumber,
      service: { id: String(service._id), name: service.name, category: service.category },
      customerName: req.user.name,
      scheduledAt: booking.scheduledAt,
      area: booking.area,
      price: booking.price,
      status: booking.status,
    });
    return res.status(201).json({ success: true, booking });
  } catch (error) {
    next(error);
  }
}

async function listMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ customer: req.user.id })
      .sort({ createdAt: -1 })
      .populate("service", "name category")
      .populate("provider", "name");
    return res.json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
}

async function listAssignedBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ provider: req.user.id })
      .sort({ createdAt: -1 })
      .populate("service", "name category")
      .populate("customer", "name");
    return res.json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
}

async function findBookingForViewer(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ success: false, message: "Invalid booking id" });
    return null;
  }
  const booking = await Booking.findById(req.params.id)
    .populate("service", "name category")
    .populate("customer", "name")
    .populate("provider", "name")
    .populate("transaction", "_id");
  if (!booking) {
    res.status(404).json({ success: false, message: "Booking not found" });
    return null;
  }

  const allowed =
    req.user.role === "admin" ||
    req.user.role === "customer" && String(booking.customer?._id) === String(req.user.id) ||
    req.user.role === "provider" && String(booking.provider?._id) === String(req.user.id);
  if (!allowed) {
    res.status(403).json({ success: false, message: "You are not allowed to view this booking" });
    return null;
  }
  return booking;
}

async function getBooking(req, res, next) {
  try {
    const booking = await findBookingForViewer(req, res);
    if (!booking) return;
    return res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
}

async function changeBookingStatus(req, res, next) {
  try {
    const { status, note } = req.body;
    const statuses = ["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];
    if (!statuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid booking status" });
    }
    if (note !== undefined && typeof note !== "string") {
      return res.status(400).json({ success: false, message: "Note must be a string" });
    }

    const booking = await bookingService.changeStatus({
      bookingId: req.params.id,
      actor: req.user,
      status,
      note,
    });
    return res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
}

async function getReceipt(req, res, next) {
  try {
    const booking = await findBookingForViewer(req, res);
    if (!booking) return;

    return res.json({
      success: true,
      receipt: {
        trackingNumber: booking.trackingNumber,
        service: booking.service?.name || "Service",
        provider: booking.provider?.name || null,
        customer: booking.customer?.name || null,
        address: booking.address,
        area: booking.area,
        scheduledAt: booking.scheduledAt,
        amount: booking.price,
        paymentStatus: booking.paymentStatus,
        paidAt: booking.paidAt || null,
        transaction: booking.transaction?._id || booking.transaction || null,
        status: booking.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createBooking,
  listMyBookings,
  listAssignedBookings,
  getBooking,
  changeBookingStatus,
  getReceipt,
};
