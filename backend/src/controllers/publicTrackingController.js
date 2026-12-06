const Booking = require("../models/Booking");

const trackingNumberPattern = /^SH-\d{4}-\d{4}$/;

async function getPublicTracking(req, res, next) {
  const { trackingNumber } = req.params;
  if (!trackingNumberPattern.test(trackingNumber)) {
    return res.status(400).json({
      success: false,
      message: "Tracking number must match the format SH-YYYY-NNNN.",
    });
  }

  try {
    const booking = await Booking.findOne({ trackingNumber })
      .select("trackingNumber status createdAt area statusHistory service")
      .populate({ path: "service", select: "name category" })
      .lean();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No booking was found for that tracking number.",
      });
    }

    return res.json({
      success: true,
      booking: {
        trackingNumber: booking.trackingNumber,
        status: booking.status,
        createdAt: booking.createdAt,
        service: booking.service
          ? { name: booking.service.name, category: booking.service.category }
          : null,
        area: booking.area,
        statusHistory: (booking.statusHistory || []).map((entry) => ({
          status: entry.status,
          timestamp: entry.at,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getPublicTracking };
